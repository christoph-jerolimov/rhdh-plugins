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
import { SidebarItemBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';
import type { RoutingDemoPageId } from './RoutingDemoContent';
import {
  ENTITY_CONTENT_PATH,
  standalonePageRouteRef,
  subPageOneRouteRef,
  subPageThreeRouteRef,
  subPageTwoRouteRef,
} from './routes';

/**
 * Local harness plugin to verify that the routing of the new frontend system
 * keeps working with the app-defaults overrides (layout, sidebar, global
 * header, catalog entity page): five pages that all link to each other, see
 * `RoutingDemoContent`. Covered by `e2e-tests/routing-demo.spec.ts`.
 *
 * - `entity-content:routing-demo` — catalog entity content tab
 * - `page:routing-demo/standalone` — page with its own content
 * - `page:routing-demo` — page that only hosts the three sub-pages as tabs
 *   (a `PageBlueprint` with a `loader` ignores its sub-pages), it redirects
 *   to its first sub-page
 * - `sub-page:routing-demo/one|two|three`
 */

const loadContent = (current: RoutingDemoPageId) => async () => {
  const { RoutingDemoContent } = await import('./RoutingDemoContent');
  return <RoutingDemoContent current={current} />;
};

const entityContent = EntityContentBlueprint.make({
  params: {
    path: ENTITY_CONTENT_PATH,
    title: 'Routing demo',
    filter: 'kind:component',
    loader: loadContent('entity-tab'),
  },
});

const standalonePage = PageBlueprint.make({
  name: 'standalone',
  params: {
    path: '/routing-demo-page',
    title: 'Routing demo page',
    routeRef: standalonePageRouteRef,
    loader: loadContent('page'),
  },
});

const subPagesPage = PageBlueprint.make({
  params: {
    path: '/routing-demo',
    title: 'Routing demo',
  },
});

const subPageOne = SubPageBlueprint.make({
  name: 'one',
  params: {
    path: 'one',
    title: 'One',
    routeRef: subPageOneRouteRef,
    loader: loadContent('sub-page-one'),
  },
});

const subPageTwo = SubPageBlueprint.make({
  name: 'two',
  params: {
    path: 'two',
    title: 'Two',
    routeRef: subPageTwoRouteRef,
    loader: loadContent('sub-page-two'),
  },
});

const subPageThree = SubPageBlueprint.make({
  name: 'three',
  params: {
    path: 'three',
    title: 'Three',
    routeRef: subPageThreeRouteRef,
    loader: loadContent('sub-page-three'),
  },
});

const sidebarItem = SidebarItemBlueprint.make({
  params: {
    title: 'Routing demo',
    icon: 'layers',
    to: '/routing-demo-page',
  },
});

export const routingDemoPlugin = createFrontendPlugin({
  pluginId: 'routing-demo',
  routes: {
    page: standalonePageRouteRef,
    subPageOne: subPageOneRouteRef,
    subPageTwo: subPageTwoRouteRef,
    subPageThree: subPageThreeRouteRef,
  },
  extensions: [
    entityContent,
    standalonePage,
    subPagesPage,
    subPageOne,
    subPageTwo,
    subPageThree,
    sidebarItem,
  ],
});
