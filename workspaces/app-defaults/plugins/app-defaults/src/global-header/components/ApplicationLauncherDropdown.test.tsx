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
import { renderInTestApp } from '@backstage/test-utils';

import { GlobalHeaderProvider } from '@red-hat-developer-hub/backstage-plugin-app-react';
import type { GlobalHeaderMenuItemData } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { ApplicationLauncherDropdown } from './ApplicationLauncherDropdown';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const renderDropdown = (menuItems: GlobalHeaderMenuItemData[] = []) =>
  renderInTestApp(
    <GlobalHeaderProvider components={[]} menuItems={menuItems}>
      <ApplicationLauncherDropdown />
    </GlobalHeaderProvider>,
  );

describe('ApplicationLauncherDropdown', () => {
  it('renders an icon button named after the translated tooltip', async () => {
    await renderDropdown();

    expect(
      screen.getByRole('button', { name: 'Application launcher' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('AppsOutlinedIcon')).toBeInTheDocument();
  });

  it('shows the empty state when no application links are contributed', async () => {
    const user = userEvent.setup();
    await renderDropdown();

    await user.click(
      screen.getByRole('button', { name: 'Application launcher' }),
    );

    expect(
      await screen.findByRole('heading', {
        name: 'No application links configured',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Configure application links in dynamic plugin config for quick access from here.',
      ),
    ).toBeInTheDocument();
  });

  it('renders links contributed to the app-launcher target', async () => {
    const user = userEvent.setup();
    await renderDropdown([
      {
        target: 'app-launcher',
        type: 'data',
        title: 'Fallback title',
        titleKey: 'applicationLauncher.developerHub',
        link: 'https://developers.redhat.com/rhdh',
      },
      {
        target: 'help',
        type: 'data',
        title: 'Help only item',
        link: '/help',
      },
    ]);

    await user.click(
      screen.getByRole('button', { name: 'Application launcher' }),
    );

    const item = await screen.findByRole('menuitem', {
      name: /Developer Hub/,
    });
    expect(item).toHaveAttribute('href', 'https://developers.redhat.com/rhdh');
    expect(
      screen.queryByText('No application links configured'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Help only item')).not.toBeInTheDocument();
  });
});
