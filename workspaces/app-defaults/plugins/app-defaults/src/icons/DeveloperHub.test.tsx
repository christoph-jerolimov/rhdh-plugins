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

import { DeveloperHubIcon } from './DeveloperHub';

describe('DeveloperHubIcon', () => {
  it('renders an MUI svg icon with the Developer Hub mark', () => {
    render(<DeveloperHubIcon />);

    const icon = screen.getByTestId('DeveloperHubIcon');
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon).toHaveClass('MuiSvgIcon-root');
    expect(icon.querySelectorAll('path').length).toBeGreaterThan(0);
    expect(icon.querySelector('path[fill="#e00"]')).toBeInTheDocument();
  });

  it('is hidden from assistive technology unless a title is given', () => {
    const { rerender } = render(<DeveloperHubIcon />);

    expect(screen.getByTestId('DeveloperHubIcon')).toHaveAttribute(
      'aria-hidden',
      'true',
    );

    rerender(<DeveloperHubIcon titleAccess="Developer Hub" />);

    expect(screen.getByTitle('Developer Hub')).toBeInTheDocument();
    expect(screen.getByTestId('DeveloperHubIcon')).not.toHaveAttribute(
      'aria-hidden',
    );
  });

  it('forwards svg icon props', () => {
    render(<DeveloperHubIcon fontSize="large" className="custom-icon" />);

    const icon = screen.getByTestId('DeveloperHubIcon');
    expect(icon).toHaveClass('MuiSvgIcon-fontSizeLarge');
    expect(icon).toHaveClass('custom-icon');
  });
});
