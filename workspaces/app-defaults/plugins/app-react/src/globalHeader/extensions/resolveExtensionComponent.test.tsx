/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  createExtension,
  coreExtensionData,
  type AppNode,
} from '@backstage/frontend-plugin-api';
import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';

import {
  resolveLazyComponent,
  resolveSyncComponent,
} from './resolveExtensionComponent';

/** Renders the resolved component from within a real extension node. */
const renderResolved = (
  resolve: (node: AppNode) => React.ComponentType<any>,
  props: Record<string, unknown> = {},
) => {
  const extension = createExtension({
    name: 'subject',
    attachTo: { id: 'ignored', input: 'ignored' },
    output: [coreExtensionData.reactElement],
    factory({ node }) {
      const Resolved = resolve(node);
      return [coreExtensionData.reactElement(<Resolved {...props} />)];
    },
  });
  return renderInTestApp(createExtensionTester(extension).reactElement());
};

describe('resolveSyncComponent', () => {
  it('renders the component and forwards props', async () => {
    const Comp = (props: { title: string }) => <div>sync {props.title}</div>;

    await renderResolved(node => resolveSyncComponent(node, Comp), {
      title: 'Support',
    });

    expect(await screen.findByText('sync Support')).toBeInTheDocument();
  });

  it('contains render errors within the extension boundary', async () => {
    const Broken = (): JSX.Element => {
      throw new Error('boom from sync component');
    };
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      await renderResolved(node => {
        const Resolved = resolveSyncComponent(node, Broken);
        return () => (
          <>
            <div>sibling content</div>
            <Resolved />
          </>
        );
      });

      expect(await screen.findByText('sibling content')).toBeInTheDocument();
      expect(
        (await screen.findAllByText(/boom from sync component/)).length,
      ).toBeGreaterThan(0);
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe('resolveLazyComponent', () => {
  it('does not call the loader until the component is rendered', () => {
    const loader = jest.fn(async () => () => null);
    const extension = createExtension({
      name: 'subject',
      attachTo: { id: 'ignored', input: 'ignored' },
      output: [coreExtensionData.reactElement],
      factory({ node }) {
        resolveLazyComponent(node, loader);
        return [coreExtensionData.reactElement(<div />)];
      },
    });

    createExtensionTester(extension).get(coreExtensionData.reactElement);

    expect(loader).not.toHaveBeenCalled();
  });

  it('renders the loaded component and forwards props', async () => {
    const Comp = (props: { title: string }) => <div>lazy {props.title}</div>;
    const loader = jest.fn(async () => Comp);

    await renderResolved(node => resolveLazyComponent(node, loader), {
      title: 'Support',
    });

    expect(await screen.findByText('lazy Support')).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(1);
  });
});
