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
import type { ReactNode } from 'react';

import { GlobalHeaderMenuItem } from './GlobalHeaderMenuItem';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const mockIconsApi = {
  icon: (id: string) => <span data-testid={`icon-${id}`} />,
  getIcon: () => undefined,
  listIconKeys: () => [] as string[],
};

const renderWithApis = (ui: ReactNode) =>
  renderInTestApp(
    <TestApiProvider apis={[[iconsApiRef, mockIconsApi]]}>
      {ui}
    </TestApiProvider>,
  );

describe('GlobalHeaderMenuItem', () => {
  it('renders a menu item link with title, sub title and icon', async () => {
    await renderWithApis(
      <GlobalHeaderMenuItem
        to="/docs"
        title="Documentation"
        subTitle="Read the docs"
        icon="article"
      />,
    );

    const item = screen.getByRole('menuitem', {
      name: 'Documentation Read the docs',
    });
    expect(item).toHaveAttribute('href', '/docs');
    expect(screen.getByTestId('icon-article')).toBeInTheDocument();
    expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();
  });

  it('marks external links with the external link indicator', async () => {
    await renderWithApis(
      <GlobalHeaderMenuItem
        to="https://docs.example.com"
        title="Documentation"
      />,
    );

    expect(
      screen.getByRole('menuitem', { name: /Documentation/ }),
    ).toHaveAttribute('href', 'https://docs.example.com');
    expect(screen.getByTestId('LaunchIcon')).toBeInTheDocument();
  });

  it('renders a plain action item without href when no link is given', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    await renderWithApis(
      <GlobalHeaderMenuItem title="Do something" onClick={onClick} />,
    );

    const item = screen.getByRole('menuitem', { name: 'Do something' });
    expect(item).not.toHaveAttribute('href');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    await user.click(item);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('calls onClick when a link item is clicked', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    await renderWithApis(
      <GlobalHeaderMenuItem to="/docs" title="Docs" onClick={onClick} />,
    );

    await user.click(screen.getByRole('menuitem', { name: 'Docs' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('translates titleKey and subTitleKey and falls back to title and subTitle', async () => {
    await renderWithApis(
      <>
        <GlobalHeaderMenuItem
          to="/register"
          title="Fallback title"
          titleKey="create.registerComponent.title"
          subTitle="Fallback sub title"
          subTitleKey="create.registerComponent.subtitle"
        />
        <GlobalHeaderMenuItem
          to="/other"
          title="Other title"
          titleKey="does.not.exist"
          subTitle="Other sub title"
          subTitleKey="does.not.exist.either"
        />
      </>,
    );

    expect(
      screen.getByRole('menuitem', {
        name: 'Register a component Import it to the catalog page',
      }),
    ).toHaveAttribute('href', '/register');
    expect(screen.queryByText('Fallback title')).not.toBeInTheDocument();
    expect(screen.queryByText('Fallback sub title')).not.toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Other title Other sub title' }),
    ).toHaveAttribute('href', '/other');
  });

  it('shows the tooltip on hover', async () => {
    const user = userEvent.setup();
    await renderWithApis(
      <GlobalHeaderMenuItem
        to="/docs"
        title="Docs"
        tooltip="Open the documentation"
      />,
    );

    await user.hover(screen.getByText('Docs'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Open the documentation',
    );
  });
});
