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
import { iconsApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import type { ReactNode } from 'react';

import { MenuItemLinkContent } from './MenuItemLinkContent';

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

describe('MenuItemLinkContent', () => {
  it('renders the label and the sub label', async () => {
    await renderWithApis(
      <MenuItemLinkContent label="Documentation" subLabel="Read the docs" />,
    );

    expect(screen.getByText('Documentation')).toBeInTheDocument();
    expect(screen.getByText('Read the docs')).toBeInTheDocument();
  });

  it('renders only the label when no sub label is given', async () => {
    const { container } = await renderWithApis(
      <MenuItemLinkContent label="Documentation" />,
    );

    expect(container.textContent).toBe('Documentation');
  });

  it('renders no text when label and sub label are missing', async () => {
    const { container } = await renderWithApis(<MenuItemLinkContent />);

    expect(container.textContent).toBe('');
  });

  it('renders the icon when an icon id is given', async () => {
    await renderWithApis(<MenuItemLinkContent icon="help" label="Help" />);

    expect(screen.getByTestId('icon-help')).toBeInTheDocument();
  });

  it('renders no icon when no icon id is given', async () => {
    await renderWithApis(<MenuItemLinkContent label="Help" />);

    expect(screen.queryByTestId(/^icon-/)).not.toBeInTheDocument();
  });

  it('shows the external link indicator only for external links', async () => {
    const { rerender } = await renderWithApis(
      <MenuItemLinkContent label="Docs" />,
    );
    expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();

    rerender(
      <TestApiProvider apis={[[iconsApiRef, mockIconsApi]]}>
        <MenuItemLinkContent label="Docs" isExternalLink />
      </TestApiProvider>,
    );
    expect(screen.getByTestId('LaunchIcon')).toBeInTheDocument();
  });
});
