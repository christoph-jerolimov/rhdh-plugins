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
import { renderInTestApp } from '@backstage/test-utils';

import { DropdownEmptyState } from './DropdownEmptyState';

describe('DropdownEmptyState', () => {
  it('renders the title as heading together with the sub title', async () => {
    await renderInTestApp(
      <DropdownEmptyState
        title="No support links"
        subTitle="Your administrator needs to set up support links."
        icon={null}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'No support links' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Your administrator needs to set up support links.'),
    ).toBeInTheDocument();
  });

  it('renders the given icon', async () => {
    await renderInTestApp(
      <DropdownEmptyState
        title="Nothing here"
        subTitle="Come back later"
        icon={<svg data-testid="empty-state-icon" />}
      />,
    );

    expect(screen.getByTestId('empty-state-icon')).toBeInTheDocument();
  });
});
