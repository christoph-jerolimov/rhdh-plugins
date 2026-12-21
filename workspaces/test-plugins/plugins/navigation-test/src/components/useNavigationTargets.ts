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

import { useRouteRef } from '@backstage/frontend-plugin-api';

import { ENTITY_CONTENT_PATH, PageId, TARGET_ENTITY } from '../constants';
import {
  catalogEntityRouteRef,
  rootRouteRef,
  subPage1RouteRef,
  subPage2RouteRef,
  subPage3RouteRef,
} from '../routes';

/**
 * Resolves the path of all test pages from their route refs. A path is
 * `undefined` when the route is not available in the app.
 */
export const useNavigationTargets = (): Record<PageId, string | undefined> => {
  const entityLink = useRouteRef(catalogEntityRouteRef);
  const pageLink = useRouteRef(rootRouteRef);
  const subPage1Link = useRouteRef(subPage1RouteRef);
  const subPage2Link = useRouteRef(subPage2RouteRef);
  const subPage3Link = useRouteRef(subPage3RouteRef);

  return {
    'entity-content': entityLink
      ? `${entityLink(TARGET_ENTITY)}${ENTITY_CONTENT_PATH}`
      : undefined,
    page: pageLink?.(),
    'sub-page-1': subPage1Link?.(),
    'sub-page-2': subPage2Link?.(),
    'sub-page-3': subPage3Link?.(),
  };
};
