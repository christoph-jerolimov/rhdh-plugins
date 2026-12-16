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

import { DropdownMenuLoading } from './DropdownMenuLoading';

describe('DropdownMenuLoading', () => {
  it('renders a busy, disabled menu item labelled as loading', async () => {
    await renderInTestApp(<DropdownMenuLoading />);

    const item = screen.getByRole('menuitem', { name: 'Loading menu' });
    expect(item).toHaveAttribute('aria-busy', 'true');
    expect(item).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows a progress bar', async () => {
    await renderInTestApp(<DropdownMenuLoading />);

    // The Backstage Progress component only appears after a short delay.
    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
  });
});
