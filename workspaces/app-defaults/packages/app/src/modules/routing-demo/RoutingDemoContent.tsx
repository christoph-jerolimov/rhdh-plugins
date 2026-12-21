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
import { Link as CoreLink } from '@backstage/core-components';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { Link as BuiLink } from '@backstage/ui';
import { useNavigate } from 'react-router-dom';
import {
  DEMO_ENTITY,
  ENTITY_CONTENT_PATH,
  standalonePageRouteRef,
  subPageOneRouteRef,
  subPageThreeRouteRef,
  subPageTwoRouteRef,
} from './routes';

export type RoutingDemoPageId =
  | 'entity-tab'
  | 'page'
  | 'sub-page-one'
  | 'sub-page-two'
  | 'sub-page-three';

const PAGE_TITLES: Record<RoutingDemoPageId, string> = {
  'entity-tab': 'Entity content tab',
  page: 'Page',
  'sub-page-one': 'Sub-page one',
  'sub-page-two': 'Sub-page two',
  'sub-page-three': 'Sub-page three',
};

const PAGE_IDS = Object.keys(PAGE_TITLES) as RoutingDemoPageId[];

/** Resolves the paths of all five demo pages through their route refs. */
function useRoutingDemoPaths(): Record<RoutingDemoPageId, string | undefined> {
  const entityLink = useRouteRef(entityRouteRef);
  const pageLink = useRouteRef(standalonePageRouteRef);
  const subPageOneLink = useRouteRef(subPageOneRouteRef);
  const subPageTwoLink = useRouteRef(subPageTwoRouteRef);
  const subPageThreeLink = useRouteRef(subPageThreeRouteRef);

  const entityPath = entityLink?.(DEMO_ENTITY);

  return {
    'entity-tab': entityPath && `${entityPath}/${ENTITY_CONTENT_PATH}`,
    page: pageLink?.(),
    'sub-page-one': subPageOneLink?.(),
    'sub-page-two': subPageTwoLink?.(),
    'sub-page-three': subPageThreeLink?.(),
  };
}

const cellStyle = { padding: '8px 16px', textAlign: 'left' as const };

/**
 * Content shared by all five routing demo pages. Renders a link to each of the
 * other four pages with three different techniques, so the e2e tests can
 * verify that each of them does a client-side navigation:
 *
 * - the `Link` of `@backstage/ui` (BUI)
 * - the `Link` of `@backstage/core-components`
 * - a plain HTML `<button>` that calls `navigate()` of react-router
 */
export const RoutingDemoContent = ({
  current,
}: {
  current: RoutingDemoPageId;
}) => {
  const paths = useRoutingDemoPaths();
  const navigate = useNavigate();

  return (
    <div data-testid="routing-demo" data-page={current} style={{ padding: 24 }}>
      <h2>Routing demo: {PAGE_TITLES[current]}</h2>
      <table>
        <thead>
          <tr>
            <th style={cellStyle}>Target</th>
            <th style={cellStyle}>BUI Link</th>
            <th style={cellStyle}>Core components Link</th>
            <th style={cellStyle}>HTML button</th>
          </tr>
        </thead>
        <tbody>
          {PAGE_IDS.filter(id => id !== current).map(id => {
            const path = paths[id];
            if (!path) {
              return (
                <tr key={id}>
                  <td style={cellStyle}>{PAGE_TITLES[id]}</td>
                  <td style={cellStyle} colSpan={3}>
                    Route not available
                  </td>
                </tr>
              );
            }
            return (
              <tr key={id}>
                <td style={cellStyle}>{PAGE_TITLES[id]}</td>
                <td style={cellStyle}>
                  <BuiLink href={path} data-testid={`routing-demo-bui-${id}`}>
                    {path}
                  </BuiLink>
                </td>
                <td style={cellStyle}>
                  <CoreLink to={path} data-testid={`routing-demo-core-${id}`}>
                    {path}
                  </CoreLink>
                </td>
                <td style={cellStyle}>
                  <button
                    type="button"
                    data-testid={`routing-demo-button-${id}`}
                    onClick={() => navigate(path)}
                  >
                    {path}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
