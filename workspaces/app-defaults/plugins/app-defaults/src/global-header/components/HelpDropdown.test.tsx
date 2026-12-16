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

import { HelpDropdown } from './HelpDropdown';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const renderHelpDropdown = (menuItems: GlobalHeaderMenuItemData[] = []) =>
  renderInTestApp(
    <GlobalHeaderProvider components={[]} menuItems={menuItems}>
      <HelpDropdown />
    </GlobalHeaderProvider>,
  );

describe('HelpDropdown', () => {
  it('renders an icon button named after the translated tooltip', async () => {
    await renderHelpDropdown();

    expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
    expect(screen.getByTestId('HelpOutlineIcon')).toBeInTheDocument();
  });

  it('shows the tooltip on hover', async () => {
    const user = userEvent.setup();
    await renderHelpDropdown();

    await user.hover(screen.getByRole('button', { name: 'Help' }));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Help');
  });

  it('shows the empty state when no help items are contributed', async () => {
    const user = userEvent.setup();
    await renderHelpDropdown();

    expect(screen.queryByText('No support links')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Help' }));

    expect(
      await screen.findByRole('heading', { name: 'No support links' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Your administrator needs to set up support links.'),
    ).toBeInTheDocument();
  });

  it('shows the empty state when only other targets have items', async () => {
    const user = userEvent.setup();
    await renderHelpDropdown([
      {
        target: 'app-launcher',
        type: 'data',
        title: 'Developer Hub',
        link: 'https://example.com',
      },
    ]);

    await user.click(screen.getByRole('button', { name: 'Help' }));

    expect(await screen.findByText('No support links')).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: /developer hub/i }),
    ).not.toBeInTheDocument();
  });

  it('renders items contributed to the help target instead of the empty state', async () => {
    const user = userEvent.setup();
    await renderHelpDropdown([
      {
        target: 'help',
        type: 'data',
        title: 'Fallback title',
        titleKey: 'help.quickStart',
        link: '/quick-start',
      },
    ]);

    await user.click(screen.getByRole('button', { name: 'Help' }));

    const item = await screen.findByRole('menuitem', { name: 'Quick start' });
    expect(item).toHaveAttribute('href', '/quick-start');
    expect(screen.queryByText('No support links')).not.toBeInTheDocument();
  });
});
