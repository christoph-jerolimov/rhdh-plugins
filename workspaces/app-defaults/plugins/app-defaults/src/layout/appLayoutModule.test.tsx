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

import { act, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { coreApis, PageBlueprint } from '@backstage/frontend-plugin-api';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { ButtonLink, Link } from '@backstage/ui';

import {
  AppDrawerContentBlueprint,
  useAppDrawer,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

import { appLayoutModule } from './appLayoutModule';

const DRAWER_ID = 'test-drawer';

const SourcePage = () => {
  const { openDrawer } = useAppDrawer();
  return (
    <div>
      <h1>Source page</h1>
      <Link href="/target">Page link</Link>
      <ButtonLink href="/target?from=button">Page button link</ButtonLink>
      <button type="button" onClick={() => openDrawer(DRAWER_ID)}>
        Open drawer
      </button>
    </div>
  );
};

const TargetPage = () => {
  const { openDrawer } = useAppDrawer();
  return (
    <div>
      <h1>Target page</h1>
      <Link href="/source">Back link</Link>
      <button type="button" onClick={() => openDrawer(DRAWER_ID)}>
        Open drawer
      </button>
    </div>
  );
};

const DrawerContent = () => (
  <div>
    <h2>Drawer content</h2>
    <Link href="/target">Drawer link</Link>
    <ButtonLink href="/source?from=drawer">Drawer button link</ButtonLink>
  </div>
);

const sourcePage = PageBlueprint.make({
  name: 'source',
  params: { path: '/source', loader: async () => <SourcePage /> },
});

const targetPage = PageBlueprint.make({
  name: 'target',
  params: { path: '/target', loader: async () => <TargetPage /> },
});

const testDrawer = AppDrawerContentBlueprint.make({
  name: DRAWER_ID,
  params: { id: DRAWER_ID, element: <DrawerContent /> },
});

/**
 * Renders a real (non-mocked) frontend app with the app layout module, so BUI
 * components use the `useNavigation` integration provided by the app root.
 */
function renderApp() {
  const rendered = renderTestApp({
    features: [appLayoutModule],
    extensions: [sourcePage, targetPage, testDrawer],
    initialRouteEntries: ['/source'],
  });
  const history = rendered.apis.get(coreApis.appHistory)!;
  const location = () => {
    const { pathname, search } = history.getSnapshot().location;
    return `${pathname}${search}`;
  };
  return { ...rendered, location };
}

describe('appLayoutModule', () => {
  // The drawer state lives in a global store, so close it between tests.
  afterEach(() => {
    const { result } = renderHook(() => useAppDrawer());
    act(() => result.current.closeDrawer(DRAWER_ID));
  });

  it('navigates client-side with BUI links rendered in a page', async () => {
    const user = userEvent.setup();
    const { location } = renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Source page' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/source');

    await user.click(screen.getByRole('link', { name: 'Page link' }));

    expect(
      await screen.findByRole('heading', { name: 'Target page' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/target');

    await user.click(screen.getByRole('link', { name: 'Back link' }));

    expect(
      await screen.findByRole('heading', { name: 'Source page' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/source');

    await user.click(screen.getByRole('link', { name: 'Page button link' }));

    expect(
      await screen.findByRole('heading', { name: 'Target page' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/target?from=button');
  });

  it('navigates client-side with BUI links rendered in a drawer', async () => {
    const user = userEvent.setup();
    const { location } = renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Source page' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Drawer content' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open drawer' }));

    expect(
      await screen.findByRole('heading', { name: 'Drawer content' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Drawer link' }));

    expect(
      await screen.findByRole('heading', { name: 'Target page' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/target');
    // The drawer lives in the app root wrapper and survives page navigation.
    expect(
      screen.getByRole('heading', { name: 'Drawer content' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Drawer button link' }));

    expect(
      await screen.findByRole('heading', { name: 'Source page' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/source?from=drawer');
  });

  it('resolves hrefs for BUI links in a page and in a drawer', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole('button', { name: 'Open drawer' }),
    );

    expect(screen.getByRole('link', { name: 'Page link' })).toHaveAttribute(
      'href',
      '/target',
    );
    expect(
      await screen.findByRole('link', { name: 'Drawer link' }),
    ).toHaveAttribute('href', '/target');
  });
});
