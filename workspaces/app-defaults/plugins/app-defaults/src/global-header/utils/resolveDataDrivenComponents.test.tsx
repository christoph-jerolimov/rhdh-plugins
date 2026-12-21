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

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { iconsApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import type { ComponentType } from 'react';

import type { GlobalHeaderComponentData } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { resolveDataDrivenComponents } from './resolveDataDrivenComponents';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const mockIconsApi = {
  icon: (id: string) => <span data-testid={`icon-${id}`} />,
  getIcon: () => undefined,
  listIconKeys: () => [] as string[],
};

const renderResolved = (item: GlobalHeaderComponentData) => {
  const [resolved] = resolveDataDrivenComponents([item]);
  const Component = resolved.component as ComponentType;
  return renderInTestApp(
    <TestApiProvider apis={[[iconsApiRef, mockIconsApi]]}>
      <Component />
    </TestApiProvider>,
  );
};

describe('resolveDataDrivenComponents', () => {
  it('returns an empty list for no items', () => {
    expect(resolveDataDrivenComponents([])).toEqual([]);
  });

  it('keeps items that already have a component untouched', () => {
    const Custom = () => <div>Custom</div>;
    const item: GlobalHeaderComponentData = {
      id: 'custom',
      component: Custom,
      priority: 10,
      title: 'Ignored title',
    };

    const [resolved] = resolveDataDrivenComponents([item]);

    expect(resolved).toBe(item);
    expect(resolved.component).toBe(Custom);
  });

  it('adds a component to data-only items and keeps their other fields and order', () => {
    const Custom = () => <div>Custom</div>;
    const dataItem: GlobalHeaderComponentData = {
      id: 'docs',
      title: 'Docs',
      icon: 'article',
      link: '/docs',
      priority: 50,
      layout: { marginLeft: 1 },
    };

    const resolved = resolveDataDrivenComponents([
      dataItem,
      { id: 'custom', component: Custom },
    ]);

    expect(resolved.map(item => item.id)).toEqual(['docs', 'custom']);
    expect(resolved[0]).toEqual({
      ...dataItem,
      component: expect.any(Function),
    });
    expect(dataItem.component).toBeUndefined();
  });

  it('renders a data-only item as icon link named after its title', async () => {
    await renderResolved({ title: 'Docs', icon: 'article', link: '/docs' });

    const link = await screen.findByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', '/docs');
    expect(screen.getByTestId('icon-article')).toBeInTheDocument();
  });

  it('prefers the translated titleKey over the title', async () => {
    await renderResolved({
      title: 'Fallback title',
      titleKey: 'create.title',
      icon: 'add',
      link: '/create',
    });

    expect(
      await screen.findByRole('link', { name: 'Self-service' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Fallback title' }),
    ).not.toBeInTheDocument();
  });

  it('falls back to the title when the titleKey has no translation', async () => {
    await renderResolved({
      title: 'Fallback title',
      titleKey: 'does.not.exist',
      icon: 'add',
      link: '/create',
    });

    expect(
      await screen.findByRole('link', { name: 'Fallback title' }),
    ).toBeInTheDocument();
  });

  it('shows the tooltip instead of the title on hover when one is given', async () => {
    const user = userEvent.setup();
    await renderResolved({
      title: 'Docs',
      tooltip: 'Open the documentation',
      icon: 'article',
      link: '/docs',
    });

    await user.hover(await screen.findByRole('link', { name: 'Docs' }));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Open the documentation',
    );
  });

  it('renders a button that calls onClick when no link is given', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    await renderResolved({ title: 'Open panel', icon: 'menu', onClick });

    const button = await screen.findByRole('button', { name: 'Open panel' });
    expect(button).not.toHaveAttribute('href');

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
