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

import { renderHook } from '@testing-library/react';

// Mirrors the i18next fallback the hook relies on: return the translation for
// a known key, otherwise the provided default value.
const messages: Record<string, string> = {
  'pages.Settings': 'Einstellungen',
  'pages.General': 'Allgemeines',
  'pageTabs.General': 'Allgemein',
  'pageTabs.Mend_io': 'Mend',
};

const t = jest.fn(
  (key: string, options?: { defaultValue?: string }) =>
    messages[key] ?? options?.defaultValue ?? key,
);

jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  useTranslationRef: () => ({ t }),
}));

// eslint-disable-next-line import/first
import { useTranslateTitle } from './useTranslateTitle';

describe('useTranslateTitle', () => {
  it('translates a title through the given namespace', () => {
    const { result } = renderHook(() => useTranslateTitle('pages'));

    expect(result.current('Settings')).toBe('Einstellungen');
  });

  it('returns the title unchanged when there is no translation', () => {
    const { result } = renderHook(() => useTranslateTitle('pages'));

    expect(result.current('My Plugin')).toBe('My Plugin');
    // An already translated title (e.g. resolved from a TranslationRefTuple by
    // the page blueprint) has no matching key and passes through as-is.
    expect(result.current('Berichte')).toBe('Berichte');
  });

  it('only looks into the requested namespaces', () => {
    const { result } = renderHook(() => useTranslateTitle('pageTabs'));

    expect(result.current('General')).toBe('Allgemein');
    expect(result.current('Settings')).toBe('Settings');
  });

  it('prefers the first namespace and falls back to the following ones', () => {
    const { result } = renderHook(() => useTranslateTitle('pages', 'pageTabs'));

    // Known in both namespaces: the first one wins.
    expect(result.current('General')).toBe('Allgemeines');
    // Only known in the second namespace.
    expect(result.current('Mend.io')).toBe('Mend');
  });

  it('replaces dots so the whole title is used as a single key', () => {
    const { result } = renderHook(() => useTranslateTitle('pageTabs'));

    result.current('Mend.io');

    expect(t).toHaveBeenCalledWith('pageTabs.Mend_io', {
      defaultValue: 'Mend.io',
    });
  });

  it('returns a stable function between renders', () => {
    const { result, rerender } = renderHook(() => useTranslateTitle('pages'));
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
