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

import { MenuItemLink } from './MenuItemLink';

jest.mock('../../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../../test-utils/mockTranslations');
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

describe('MenuItemLink', () => {
  it('renders title, sub title and icon', async () => {
    await renderWithApis(
      <MenuItemLink
        to="/docs"
        title="Documentation"
        subTitle="Read the docs"
        icon="article"
      />,
    );

    expect(screen.getByText('Documentation')).toBeInTheDocument();
    expect(screen.getByText('Read the docs')).toBeInTheDocument();
    expect(screen.getByTestId('icon-article')).toBeInTheDocument();
  });

  it('prefers the translated titleKey over the title', async () => {
    await renderWithApis(
      <MenuItemLink
        to="/settings"
        title="Fallback title"
        titleKey="profile.settings"
      />,
    );

    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.queryByText('Fallback title')).not.toBeInTheDocument();
  });

  it('falls back to the title when the titleKey has no translation', async () => {
    await renderWithApis(
      <MenuItemLink
        to="/settings"
        title="Fallback title"
        titleKey="does.not.exist"
      />,
    );

    expect(screen.getByText('Fallback title')).toBeInTheDocument();
    expect(screen.queryByText('does.not.exist')).not.toBeInTheDocument();
  });

  it('renders no title when the titleKey is unknown and no title is given', async () => {
    const { container } = await renderWithApis(
      <MenuItemLink to="/settings" titleKey="does.not.exist" />,
    );

    expect(container.textContent).toBe('');
  });

  it('translates the subTitleKey and falls back to the subTitle', async () => {
    await renderWithApis(
      <>
        <MenuItemLink
          to="/a"
          title="A"
          subTitle="Fallback sub title"
          subTitleKey="create.registerComponent.subtitle"
        />
        <MenuItemLink
          to="/b"
          title="B"
          subTitle="Other sub title"
          subTitleKey="does.not.exist"
        />
      </>,
    );

    expect(
      screen.getByText('Import it to the catalog page'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Fallback sub title')).not.toBeInTheDocument();
    expect(screen.getByText('Other sub title')).toBeInTheDocument();
  });

  it.each(['https://example.com/docs', 'http://example.com/docs'])(
    'shows the external link indicator for %s',
    async to => {
      await renderWithApis(<MenuItemLink to={to} title="Docs" />);

      expect(screen.getByTestId('LaunchIcon')).toBeInTheDocument();
    },
  );

  it.each(['/docs', 'docs', ''])(
    'shows no external link indicator for "%s"',
    async to => {
      await renderWithApis(<MenuItemLink to={to} title="Docs" />);

      expect(screen.getByText('Docs')).toBeInTheDocument();
      expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();
    },
  );

  it('shows the tooltip on hover when a tooltip is given', async () => {
    const user = userEvent.setup();
    await renderWithApis(
      <MenuItemLink to="/docs" title="Docs" tooltip="Open the documentation" />,
    );

    await user.hover(screen.getByText('Docs'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Open the documentation',
    );
  });

  it('renders no tooltip when no tooltip is given', async () => {
    const user = userEvent.setup();
    await renderWithApis(<MenuItemLink to="/docs" title="Docs" />);

    await user.hover(screen.getByText('Docs'));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Docs')).not.toBeInTheDocument();
  });
});
