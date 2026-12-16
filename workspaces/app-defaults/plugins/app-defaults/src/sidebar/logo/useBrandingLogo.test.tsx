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
import { mockApis, TestApiProvider } from '@backstage/frontend-test-utils';

import { useBrandingFullLogo, useBrandingIconLogo } from './useBrandingLogo';

type Scheme = 'light' | 'dark';

const wrapper = (branding: object, scheme?: Scheme) => {
  const theme = createTheme({
    palette: scheme
      ? ({ rhdh: { general: { appBarBackgroundScheme: scheme } } } as object)
      : {},
  });
  const configApi = mockApis.config({ data: { app: { branding } } });
  return ({ children }: { children: ReactNode }) => (
    <ThemeProvider theme={theme}>
      <TestApiProvider apis={[configApi]}>{children}</TestApiProvider>
    </ThemeProvider>
  );
};

describe('useBrandingFullLogo', () => {
  it('returns undefined when nothing is configured', () => {
    const { result } = renderHook(() => useBrandingFullLogo(), {
      wrapper: wrapper({}),
    });

    expect(result.current).toBeUndefined();
  });

  it('returns a plain string from app.branding.fullLogo for any scheme', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { result } = renderHook(() => useBrandingFullLogo(), {
        wrapper: wrapper({ fullLogo: 'config-full' }, scheme),
      });

      expect(result.current).toBe('config-full');
    }
  });

  it('picks the themed variant for the app bar background scheme', () => {
    const branding = { fullLogo: { light: 'light-full', dark: 'dark-full' } };

    expect(
      renderHook(() => useBrandingFullLogo(), {
        wrapper: wrapper(branding, 'light'),
      }).result.current,
    ).toBe('light-full');
    expect(
      renderHook(() => useBrandingFullLogo(), {
        wrapper: wrapper(branding, 'dark'),
      }).result.current,
    ).toBe('dark-full');
    // No RHDH palette: the scheme defaults to dark.
    expect(
      renderHook(() => useBrandingFullLogo(), { wrapper: wrapper(branding) })
        .result.current,
    ).toBe('dark-full');
  });

  it('prefers an explicit logo over the app config', () => {
    const { result } = renderHook(() => useBrandingFullLogo('prop-full'), {
      wrapper: wrapper({ fullLogo: 'config-full' }),
    });

    expect(result.current).toBe('prop-full');
  });

  it('picks the themed variant of an explicit logo', () => {
    const { result } = renderHook(
      () => useBrandingFullLogo({ light: 'prop-light', dark: 'prop-dark' }),
      { wrapper: wrapper({ fullLogo: 'config-full' }, 'light') },
    );

    expect(result.current).toBe('prop-light');
  });

  it('does not read app.branding.iconLogo', () => {
    const { result } = renderHook(() => useBrandingFullLogo(), {
      wrapper: wrapper({ iconLogo: 'config-icon' }),
    });

    expect(result.current).toBeUndefined();
  });
});

describe('useBrandingIconLogo', () => {
  it('returns undefined when nothing is configured', () => {
    const { result } = renderHook(() => useBrandingIconLogo(), {
      wrapper: wrapper({ fullLogo: 'config-full' }),
    });

    expect(result.current).toBeUndefined();
  });

  it('reads app.branding.iconLogo and picks the themed variant', () => {
    expect(
      renderHook(() => useBrandingIconLogo(), {
        wrapper: wrapper({ iconLogo: 'config-icon' }),
      }).result.current,
    ).toBe('config-icon');
    expect(
      renderHook(() => useBrandingIconLogo(), {
        wrapper: wrapper(
          { iconLogo: { light: 'light-icon', dark: 'dark-icon' } },
          'light',
        ),
      }).result.current,
    ).toBe('light-icon');
  });

  it('prefers an explicit logo over the app config', () => {
    const { result } = renderHook(() => useBrandingIconLogo('prop-icon'), {
      wrapper: wrapper({ iconLogo: 'config-icon' }),
    });

    expect(result.current).toBe('prop-icon');
  });
});
