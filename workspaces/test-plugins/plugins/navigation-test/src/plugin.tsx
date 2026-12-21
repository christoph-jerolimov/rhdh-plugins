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

import {
  createFrontendPlugin,
  PageBlueprint,
  SubPageBlueprint,
} from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { RiRouteLine } from '@remixicon/react';

import { ENTITY_CONTENT_PATH } from './constants';
import {
  catalogEntityRouteRef,
  rootRouteRef,
  subPage1RouteRef,
  subPage2RouteRef,
  subPage3RouteRef,
} from './routes';

/**
 * The page has no loader on purpose: it renders the plugin header with one tab
 * per sub page, and opening the page itself redirects to the first sub page.
 */
const navigationTestPage = PageBlueprint.make({
  params: {
    path: '/navigation-test',
    title: 'Navigation Tests',
    icon: <RiRouteLine />,
    routeRef: rootRouteRef,
  },
});

const subPage1 = SubPageBlueprint.make({
  name: 'sub-page-1',
  params: {
    path: 'sub-page-1',
    title: 'Sub page 1',
    routeRef: subPage1RouteRef,
    loader: () =>
      import('./components/NavigationTestContent').then(m => (
        <m.NavigationTestContent pageId="sub-page-1" />
      )),
  },
});

const subPage2 = SubPageBlueprint.make({
  name: 'sub-page-2',
  params: {
    path: 'sub-page-2',
    title: 'Sub page 2',
    routeRef: subPage2RouteRef,
    loader: () =>
      import('./components/NavigationTestContent').then(m => (
        <m.NavigationTestContent pageId="sub-page-2" />
      )),
  },
});

const subPage3 = SubPageBlueprint.make({
  name: 'sub-page-3',
  params: {
    path: 'sub-page-3',
    title: 'Sub page 3',
    routeRef: subPage3RouteRef,
    loader: () =>
      import('./components/NavigationTestContent').then(m => (
        <m.NavigationTestContent pageId="sub-page-3" />
      )),
  },
});

const navigationTestEntityContent = EntityContentBlueprint.make({
  params: {
    path: ENTITY_CONTENT_PATH,
    title: 'Navigation Tests',
    loader: () =>
      import('./components/NavigationTestContent').then(m => (
        <m.NavigationTestContent pageId="entity-content" />
      )),
  },
});

/**
 * Frontend plugin to test the routing of the new frontend system. It adds a
 * catalog entity content tab, a page and three sub pages that all link to each
 * other.
 *
 * @public
 */
export const navigationTestPlugin = createFrontendPlugin({
  pluginId: 'navigation-test',
  info: { packageJson: () => import('../package.json') },
  extensions: [
    navigationTestPage,
    subPage1,
    subPage2,
    subPage3,
    navigationTestEntityContent,
  ],
  routes: {
    root: rootRouteRef,
    subPage1: subPage1RouteRef,
    subPage2: subPage2RouteRef,
    subPage3: subPage3RouteRef,
  },
  externalRoutes: {
    catalogEntity: catalogEntityRouteRef,
  },
});
