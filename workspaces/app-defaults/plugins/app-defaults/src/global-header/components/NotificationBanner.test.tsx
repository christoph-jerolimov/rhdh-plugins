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
import { iconsApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';

import {
  NotificationBanner,
  type NotificationBannerProps,
} from './NotificationBanner';

jest.mock('../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const STORAGE_KEY = 'global-header/NotificationBanner';

const mockIconsApi = {
  icon: (id: string) => <span data-testid={`icon-${id}`} />,
  getIcon: () => undefined,
  listIconKeys: () => [] as string[],
};

const renderBanner = (props: NotificationBannerProps) =>
  renderInTestApp(
    <TestApiProvider apis={[[iconsApiRef, mockIconsApi]]}>
      <NotificationBanner {...props} />
    </TestApiProvider>,
  );

describe('NotificationBanner', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the title as alert', async () => {
    await renderBanner({ title: 'Scheduled maintenance tonight' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Scheduled maintenance tonight',
    );
  });

  it('renders nothing when the title is empty', async () => {
    await renderBanner({ title: '' });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders the title as plain text by default', async () => {
    await renderBanner({ title: 'See [the docs](https://example.com/docs)' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'See [the docs](https://example.com/docs)',
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('renders the title as markdown when markdown is enabled', async () => {
    await renderBanner({
      title: 'See [the docs](https://example.com/docs)',
      markdown: true,
    });

    expect(screen.getByRole('link', { name: /the docs/ })).toHaveAttribute(
      'href',
      'https://example.com/docs',
    );
  });

  it('renders the icon only when one is configured', async () => {
    const { unmount } = await renderBanner({ title: 'No icon' });
    expect(screen.queryByTestId(/^icon-/)).not.toBeInTheDocument();
    unmount();

    await renderBanner({ title: 'With icon', icon: 'warning' });
    expect(screen.getByTestId('icon-warning')).toBeInTheDocument();
  });

  it('applies the configured colors and layout', async () => {
    await renderBanner({
      title: 'Colored',
      textColor: 'rgb(1, 2, 3)',
      backgroundColor: 'rgb(4, 5, 6)',
      borderColor: 'rgb(7, 8, 9)',
      layout: { textAlign: 'left' },
    });

    expect(screen.getByRole('alert')).toHaveStyle({
      color: 'rgb(1, 2, 3)',
      backgroundColor: 'rgb(4, 5, 6)',
      borderColor: 'rgb(7, 8, 9)',
      textAlign: 'left',
    });
  });

  it.each([undefined, 'none'] as const)(
    'has no close button when dismiss is %s',
    async dismiss => {
      await renderBanner({ title: 'Not dismissable', dismiss });

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    },
  );

  it('hides the banner for the session without touching localStorage', async () => {
    const user = userEvent.setup();
    const { unmount } = await renderBanner({
      title: 'Session banner',
      dismiss: 'session',
    });

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

    // A fresh mount (e.g. page reload) shows the banner again.
    unmount();
    await renderBanner({ title: 'Session banner', dismiss: 'session' });
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('persists the dismissal in localStorage keyed by id', async () => {
    const user = userEvent.setup();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ other: 'dismissed' }));
    const { unmount } = await renderBanner({
      id: 'maintenance',
      title: 'Stored banner',
      dismiss: 'localstorage',
    });

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      other: 'dismissed',
      maintenance: 'dismissed',
    });

    // A fresh mount stays dismissed.
    unmount();
    await renderBanner({
      id: 'maintenance',
      title: 'Stored banner',
      dismiss: 'localstorage',
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('uses the title as storage key when no id is given', async () => {
    const user = userEvent.setup();
    await renderBanner({ title: 'Stored banner', dismiss: 'localstorage' });

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      'Stored banner': 'dismissed',
    });
  });

  it('ignores a stored dismissal unless dismiss is localstorage', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ maintenance: 'dismissed' }),
    );

    await renderBanner({
      id: 'maintenance',
      title: 'Still visible',
      dismiss: 'session',
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Still visible');
  });

  it('still shows and dismisses the banner when the stored value is invalid JSON', async () => {
    const user = userEvent.setup();
    localStorage.setItem(STORAGE_KEY, 'not-json');

    await renderBanner({
      id: 'maintenance',
      title: 'Stored banner',
      dismiss: 'localstorage',
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('not-json');
  });

  it('warns and renders without close button for an unsupported dismiss option', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await renderBanner({ title: 'Banner', dismiss: 'forever' as any });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(
      'Unsupported dismiss option "forever", currently supported "none", "session" or "localstorage"!',
    );
  });
});
