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

import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import { useAppBarBackgroundScheme } from './useAppBarBackgroundScheme';

const themeWrapper = (palette: object) => {
  const theme = createTheme({ palette });
  return ({ children }: { children: ReactNode }) => (
    <ThemeProvider theme={theme}>{children}</ThemeProvider>
  );
};

describe('useAppBarBackgroundScheme', () => {
  it('defaults to dark without a theme provider', () => {
    const { result } = renderHook(() => useAppBarBackgroundScheme());

    expect(result.current).toBe('dark');
  });

  it('defaults to dark when the theme has no RHDH palette, even in light mode', () => {
    const { result } = renderHook(() => useAppBarBackgroundScheme(), {
      wrapper: themeWrapper({ mode: 'light' }),
    });

    expect(result.current).toBe('dark');
  });

  it('defaults to dark when the RHDH palette does not set a scheme', () => {
    const { result } = renderHook(() => useAppBarBackgroundScheme(), {
      wrapper: themeWrapper({ rhdh: { general: {} } }),
    });

    expect(result.current).toBe('dark');
  });

  it.each(['light', 'dark'] as const)(
    'returns the %s scheme from the RHDH palette',
    scheme => {
      const { result } = renderHook(() => useAppBarBackgroundScheme(), {
        wrapper: themeWrapper({
          rhdh: { general: { appBarBackgroundScheme: scheme } },
        }),
      });

      expect(result.current).toBe(scheme);
    },
  );
});
