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

import { render, screen } from '@testing-library/react';

import { LogoIcon } from './LogoIcon';

describe('LogoIcon', () => {
  it('renders the compact logo with its default size', () => {
    render(<LogoIcon />);

    const logo = screen.getByTestId('default-icon-logo');
    expect(logo.tagName.toLowerCase()).toBe('svg');
    expect(logo).toHaveAttribute('width', '28');
    expect(logo).toHaveAttribute('viewBox', '0 0 192 145');
    expect(logo.querySelector('path[fill="#e00"]')).toBeInTheDocument();
  });

  it('lets svg props override the defaults', () => {
    render(
      <LogoIcon width="48" data-testid="custom-logo" aria-label="RHDH logo" />,
    );

    const logo = screen.getByTestId('custom-logo');
    expect(logo).toHaveAttribute('width', '48');
    expect(logo).toHaveAttribute('aria-label', 'RHDH logo');
    expect(screen.queryByTestId('default-icon-logo')).not.toBeInTheDocument();
  });
});
