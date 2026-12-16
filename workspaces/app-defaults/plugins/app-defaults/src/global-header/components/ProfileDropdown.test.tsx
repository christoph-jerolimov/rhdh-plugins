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

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useUserProfile } from '@backstage/plugin-user-settings';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';

import { GlobalHeaderProvider } from '@red-hat-developer-hub/backstage-plugin-app-react';
import type { GlobalHeaderMenuItemData } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { ProfileDropdown } from './ProfileDropdown';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

jest.mock('@backstage/plugin-user-settings', () => ({
  useUserProfile: jest.fn(),
}));

const mockUseUserProfile = useUserProfile as jest.Mock;
const mockGetEntityByRef = jest.fn();

const settingsMenuItem: GlobalHeaderMenuItemData = {
  target: 'profile',
  type: 'data',
  title: 'Account settings',
  link: '/settings',
};

const mockProfile = (overrides: Record<string, unknown> = {}) => {
  mockUseUserProfile.mockReturnValue({
    displayName: 'user:default/jdoe',
    backstageIdentity: { userEntityRef: 'user:default/jdoe' },
    profile: {},
    loading: false,
    ...overrides,
  });
};

const renderProfileDropdown = (
  menuItems: GlobalHeaderMenuItemData[] = [settingsMenuItem],
) =>
  renderInTestApp(
    <TestApiProvider
      apis={[[catalogApiRef, { getEntityByRef: mockGetEntityByRef }]]}
    >
      <GlobalHeaderProvider components={[]} menuItems={menuItems}>
        <ProfileDropdown />
      </GlobalHeaderProvider>
    </TestApiProvider>,
  );

describe('ProfileDropdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetEntityByRef.mockResolvedValue(undefined);
    mockProfile();
  });

  it('renders nothing when no profile menu items are contributed', async () => {
    await renderProfileDropdown([]);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the display name from the catalog user profile', async () => {
    mockGetEntityByRef.mockResolvedValue({
      metadata: { name: 'jdoe', title: 'Title Doe' },
      spec: { profile: { displayName: 'Jane Doe' } },
    });

    await renderProfileDropdown();

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Jane Doe, Settings' }),
    ).toBeInTheDocument();
    expect(mockGetEntityByRef).toHaveBeenCalledWith('user:default/jdoe');
  });

  it('falls back to the catalog entity title when there is no profile display name', async () => {
    mockGetEntityByRef.mockResolvedValue({
      metadata: { name: 'jdoe', title: 'Title Doe' },
      spec: {},
    });

    await renderProfileDropdown();

    expect(await screen.findByText('Title Doe')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Title Doe, Settings' }),
    ).toBeInTheDocument();
  });

  it('falls back to the identity display name when the user is not in the catalog', async () => {
    mockProfile({ displayName: 'John Identity' });

    await renderProfileDropdown();

    await waitFor(() => expect(mockGetEntityByRef).toHaveBeenCalled());
    expect(screen.getByText('John Identity')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'John Identity, Settings' }),
    ).toBeInTheDocument();
  });

  it('falls back to the identity display name when the catalog request fails', async () => {
    mockGetEntityByRef.mockRejectedValue(new Error('catalog down'));
    mockProfile({ displayName: 'John Identity' });

    await renderProfileDropdown();

    await waitFor(() => expect(mockGetEntityByRef).toHaveBeenCalled());
    expect(
      await screen.findByRole('button', { name: 'John Identity, Settings' }),
    ).toBeInTheDocument();
  });

  it('formats an entity ref display name as capitalized user name', async () => {
    mockProfile({ displayName: 'user:default/jdoe' });

    await renderProfileDropdown();

    expect(screen.getByText('Jdoe')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Jdoe, Settings' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('user:default/jdoe')).not.toBeInTheDocument();
  });

  it('does not query the catalog without a user entity ref', async () => {
    mockProfile({ displayName: 'Guest', backstageIdentity: undefined });

    await renderProfileDropdown();

    expect(
      screen.getByRole('button', { name: 'Guest, Settings' }),
    ).toBeInTheDocument();
    expect(mockGetEntityByRef).not.toHaveBeenCalled();
  });

  it('uses only the translated settings label when no name is available', async () => {
    mockProfile({ displayName: undefined, backstageIdentity: undefined });

    await renderProfileDropdown();

    expect(
      screen.getByRole('button', { name: 'Settings' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('AccountCircleOutlinedIcon')).toBeInTheDocument();
  });

  it('renders the profile picture with a translated alt text', async () => {
    mockProfile({ profile: { picture: 'https://example.com/avatar.png' } });

    await renderProfileDropdown();

    expect(screen.getByAltText('Profile picture')).toHaveAttribute(
      'src',
      'https://example.com/avatar.png',
    );
    expect(
      screen.queryByTestId('AccountCircleOutlinedIcon'),
    ).not.toBeInTheDocument();
  });

  it('hides name and avatar while the profile is loading', async () => {
    mockProfile({ displayName: 'John Identity', loading: true });

    await renderProfileDropdown();

    expect(screen.queryByText('John Identity')).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('AccountCircleOutlinedIcon'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'John Identity, Settings' }),
    ).toBeInTheDocument();
  });

  it('shows the translated settings tooltip on hover', async () => {
    const user = userEvent.setup();
    mockProfile({ displayName: 'John Identity' });
    await renderProfileDropdown();

    await user.hover(screen.getByRole('button', { name: /Settings/ }));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Settings');
  });

  it('opens the menu with the contributed profile items', async () => {
    const user = userEvent.setup();
    mockProfile({ displayName: 'John Identity' });
    await renderProfileDropdown();

    await user.click(screen.getByRole('button', { name: /Settings/ }));

    expect(
      await screen.findByRole('menuitem', { name: 'Account settings' }),
    ).toHaveAttribute('href', '/settings');
  });
});
