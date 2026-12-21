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
import { errorApiRef, identityApiRef } from '@backstage/core-plugin-api';
import { iconsApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import type { ReactNode } from 'react';

import { LogoutButton } from './LogoutButton';

jest.mock('../../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const mockIconsApi = {
  icon: (id: string) => <span data-testid={`icon-${id}`} />,
  getIcon: () => undefined,
  listIconKeys: () => [] as string[],
};

const mockSignOut = jest.fn();
const mockErrorPost = jest.fn();

const renderLogoutButton = (ui: ReactNode = <LogoutButton />) =>
  renderInTestApp(
    <TestApiProvider
      apis={[
        [iconsApiRef, mockIconsApi],
        [identityApiRef, { signOut: mockSignOut }],
        [errorApiRef, { post: mockErrorPost }],
      ]}
    >
      {ui}
    </TestApiProvider>,
  );

describe('LogoutButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSignOut.mockResolvedValue(undefined);
  });

  it('renders a translated sign out menu item with the logout icon', async () => {
    await renderLogoutButton();

    expect(
      screen.getByRole('menuitem', { name: 'Sign out' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('icon-logout')).toBeInTheDocument();
  });

  it('signs the user out when clicked', async () => {
    const user = userEvent.setup();
    await renderLogoutButton();

    expect(mockSignOut).not.toHaveBeenCalled();
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockErrorPost).not.toHaveBeenCalled();
  });

  it('reports a failed sign out to the error api', async () => {
    const user = userEvent.setup();
    const error = new Error('sign out failed');
    mockSignOut.mockRejectedValue(error);
    await renderLogoutButton();

    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => expect(mockErrorPost).toHaveBeenCalledWith(error));
  });

  it('renders a divider above the item unless hideDivider is set', async () => {
    const { unmount } = await renderLogoutButton();
    expect(screen.getByRole('separator')).toBeInTheDocument();
    unmount();

    await renderLogoutButton(<LogoutButton hideDivider />);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Sign out' }),
    ).toBeInTheDocument();
  });
});
