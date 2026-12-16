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

import { createExtensionTester } from '@backstage/frontend-test-utils';
import { render, screen } from '@testing-library/react';

import { GlobalHeaderComponentBlueprint } from './GlobalHeaderComponentBlueprint';
import { globalHeaderComponentDataRef } from './dataRefs';

jest.mock('./resolveExtensionComponent', () => ({
  resolveLazyComponent: jest.fn(() => {
    const Lazy = () => <div>lazy component</div>;
    return Lazy;
  }),
  resolveSyncComponent: jest.fn((_node: unknown, Comp: any) => {
    const Sync = (props: any) => <Comp {...props} />;
    return Sync;
  }),
}));

const { resolveLazyComponent, resolveSyncComponent } = jest.requireMock(
  './resolveExtensionComponent',
) as { resolveLazyComponent: jest.Mock; resolveSyncComponent: jest.Mock };

describe('GlobalHeaderComponentBlueprint', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('attaches to the components input of the global header', () => {
    const extension = GlobalHeaderComponentBlueprint.make({
      name: 'support',
      params: { title: 'Support', link: '/support' },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('gh-component');
    expect(spec.name).toBe('support');
    expect(spec.attachTo).toEqual({
      id: 'app-root-wrapper:app/global-header',
      input: 'components',
    });
  });

  it('yields data-driven fields including title, titleKey and tooltip', () => {
    const onClick = jest.fn();
    const layout = { flexGrow: 1 };
    const tester = createExtensionTester(
      GlobalHeaderComponentBlueprint.make({
        name: 'support',
        params: {
          icon: 'support',
          title: 'Support',
          titleKey: 'header.support',
          tooltip: 'Get support',
          link: '/support',
          onClick,
          priority: 10,
          layout,
        },
      }),
    );

    expect(tester.get(globalHeaderComponentDataRef)).toEqual({
      id: 'gh-component:support',
      icon: 'support',
      title: 'Support',
      titleKey: 'header.support',
      tooltip: 'Get support',
      link: '/support',
      onClick,
      priority: 10,
      layout,
    });
    expect(resolveLazyComponent).not.toHaveBeenCalled();
    expect(resolveSyncComponent).not.toHaveBeenCalled();
  });

  it('yields only the id for a data-driven item without any data fields', () => {
    const tester = createExtensionTester(
      GlobalHeaderComponentBlueprint.make({ name: 'empty', params: {} }),
    );

    const data = tester.get(globalHeaderComponentDataRef);
    expect(data.id).toBe('gh-component:empty');
    expect(data.component).toBeUndefined();
    expect(data.title).toBeUndefined();
    expect(data.titleKey).toBeUndefined();
    expect(data.tooltip).toBeUndefined();
  });

  it('lets app-config override the priority of a data-driven item', () => {
    const tester = createExtensionTester(
      GlobalHeaderComponentBlueprint.make({
        name: 'support',
        params: { title: 'Support', link: '/support', priority: 10 },
      }),
      { config: { priority: 200 } },
    );

    expect(tester.get(globalHeaderComponentDataRef)).toMatchObject({
      title: 'Support',
      priority: 200,
    });
  });

  it('resolves a sync component and drops the data fields', () => {
    const Custom = () => <div>custom toolbar item</div>;
    const layout = { ml: 2 };
    const tester = createExtensionTester(
      GlobalHeaderComponentBlueprint.make({
        name: 'custom',
        params: {
          component: Custom,
          title: 'Ignored title',
          titleKey: 'ignored.key',
          tooltip: 'Ignored tooltip',
          icon: 'ignored',
          link: '/ignored',
          priority: 5,
          layout,
        },
      }),
    );

    const data = tester.get(globalHeaderComponentDataRef);
    expect(data).toEqual({
      id: 'gh-component:custom',
      component: expect.any(Function),
      priority: 5,
      layout,
    });
    expect(resolveSyncComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        spec: expect.objectContaining({ id: 'gh-component:custom' }),
      }),
      Custom,
    );

    const Resolved = data.component!;
    render(<Resolved />);
    expect(screen.getByText('custom toolbar item')).toBeInTheDocument();
  });

  it('prefers the loader over the sync component', () => {
    const Custom = () => null;
    const loader = async () => Custom;
    const tester = createExtensionTester(
      GlobalHeaderComponentBlueprint.make({
        name: 'lazy',
        params: { loader, component: Custom },
      }),
      { config: { priority: 42 } },
    );

    const data = tester.get(globalHeaderComponentDataRef);
    expect(data.id).toBe('gh-component:lazy');
    expect(data.priority).toBe(42);
    expect(resolveLazyComponent).toHaveBeenCalledWith(
      expect.objectContaining({
        spec: expect.objectContaining({ id: 'gh-component:lazy' }),
      }),
      loader,
    );
    expect(resolveSyncComponent).not.toHaveBeenCalled();

    const Resolved = data.component!;
    render(<Resolved />);
    expect(screen.getByText('lazy component')).toBeInTheDocument();
  });
});
