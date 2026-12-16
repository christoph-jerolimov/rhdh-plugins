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
import { useUserProfile } from '@backstage/plugin-user-settings';
import { iconsApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';

import { MyProfileMenuItem } from './MyProfileMenuItem';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

jest.mock('@backstage/plugin-user-settings', () => ({
  useUserProfile: jest.fn(),
}));

const mockIconsApi = {
  icon: (id: string) => <span data-testid={`icon-${id}`} />,
  getIcon: () => undefined,
  listIconKeys: () => [] as string[],
};

const mockIdentity = (userEntityRef?: string) =>
  (useUserProfile as jest.Mock).mockReturnValue({
    backstageIdentity: userEntityRef ? { userEntityRef } : undefined,
  });

const renderMenuItem = (handleClose?: () => void) =>
  renderInTestApp(
    <TestApiProvider apis={[[iconsApiRef, mockIconsApi]]}>
      <MyProfileMenuItem handleClose={handleClose} />
    </TestApiProvider>,
  );

describe('MyProfileMenuItem', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('links to the catalog page of the signed-in user', async () => {
    mockIdentity('user:default/jdoe');

    await renderMenuItem();

    const item = screen.getByRole('menuitem', { name: 'My profile' });
    expect(item).toHaveAttribute('href', '/catalog/default/user/jdoe');
    expect(screen.getByTestId('icon-account')).toBeInTheDocument();
  });

  it('uses the namespace of the user entity ref', async () => {
    mockIdentity('user:engineering/jdoe');

    await renderMenuItem();

    expect(
      screen.getByRole('menuitem', { name: 'My profile' }),
    ).toHaveAttribute('href', '/catalog/engineering/user/jdoe');
  });

  it('calls handleClose when clicked', async () => {
    const user = userEvent.setup();
    const handleClose = jest.fn();
    mockIdentity('user:default/jdoe');

    await renderMenuItem(handleClose);
    await user.click(screen.getByRole('menuitem', { name: 'My profile' }));

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the guest user', 'user:default/guest'],
    ['a guest in the development namespace', 'user:development/guest'],
    ['an invalid entity ref', 'not a valid ref:'],
    ['a missing identity', undefined],
  ])('renders nothing for %s', async (_description, userEntityRef) => {
    mockIdentity(userEntityRef);

    await renderMenuItem();

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    expect(screen.queryByText('My profile')).not.toBeInTheDocument();
  });
});
