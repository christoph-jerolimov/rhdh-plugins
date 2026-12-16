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

import { render } from '@testing-library/react';

import { Trans } from './Trans';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

describe('Trans', () => {
  it('renders the translated message', () => {
    const { container } = render(<Trans message="profile.signOut" />);

    expect(container).toHaveTextContent('Sign out');
  });

  it('renders nested message keys', () => {
    const { container } = render(
      <Trans message="create.registerComponent.title" />,
    );

    expect(container).toHaveTextContent('Register a component');
  });

  it('interpolates the params into the message', () => {
    const { container } = render(
      <Trans
        message="notifications.unsupportedDismissOption"
        params={{ option: 'forever' }}
      />,
    );

    expect(container).toHaveTextContent(
      'Unsupported dismiss option "forever", currently supported "none", "session" or "localstorage"!',
    );
  });
});
