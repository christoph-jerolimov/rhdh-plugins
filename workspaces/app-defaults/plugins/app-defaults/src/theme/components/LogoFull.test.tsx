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
import { createTheme, ThemeProvider } from '@mui/material/styles';

import { LogoFull } from './LogoFull';

const renderLogo = (
  mode: 'light' | 'dark',
  props: React.ComponentProps<'svg'> = {},
) =>
  render(
    <ThemeProvider theme={createTheme({ palette: { mode } })}>
      <LogoFull {...props} />
    </ThemeProvider>,
  );

describe('LogoFull', () => {
  it('renders the full logo with its default size', () => {
    renderLogo('light');

    const logo = screen.getByTestId('default-full-logo');
    expect(logo.tagName.toLowerCase()).toBe('svg');
    expect(logo).toHaveAttribute('width', '170');
    expect(logo).toHaveAttribute('viewBox', '0 0 931.8 244');
    expect(logo.querySelector('path[fill="#e00"]')).toBeInTheDocument();
  });

  it('uses a black wordmark in light mode', () => {
    renderLogo('light');

    expect(
      screen.getByTestId('default-full-logo').querySelector('g'),
    ).toHaveAttribute('fill', '#000');
  });

  it('uses a white wordmark in dark mode', () => {
    renderLogo('dark');

    expect(
      screen.getByTestId('default-full-logo').querySelector('g'),
    ).toHaveAttribute('fill', '#fff');
  });

  it('falls back to the light wordmark without a theme provider', () => {
    render(<LogoFull />);

    expect(
      screen.getByTestId('default-full-logo').querySelector('g'),
    ).toHaveAttribute('fill', '#000');
  });

  it('lets svg props override the defaults', () => {
    renderLogo('light', { width: '300', 'aria-label': 'RHDH logo' });

    const logo = screen.getByTestId('default-full-logo');
    expect(logo).toHaveAttribute('width', '300');
    expect(logo).toHaveAttribute('aria-label', 'RHDH logo');
  });
});
