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
import { Box, Flex, Link as BuiLink, Text } from '@backstage/ui';
import { useLocation, useNavigate } from 'react-router-dom';

import { APP_INSTANCE_ID, PAGE_IDS, PAGE_TITLES, PageId } from '../constants';
import { useNavigationTargets } from './useNavigationTargets';

const cellStyle = { padding: '8px 16px', textAlign: 'left' as const };

/**
 * Content of all navigation test pages. It links to all test pages, each time
 * with three different techniques.
 */
export const NavigationTestContent = ({ pageId }: { pageId: PageId }) => {
  const targets = useNavigationTargets();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <Box p="4" data-testid="nav-test-content">
      <Flex direction="column" gap="2">
        <Text as="h2" variant="title-small">
          Current page:{' '}
          <span data-testid="nav-test-current-page">{PAGE_TITLES[pageId]}</span>
        </Text>
        <Text as="p">
          Path: <code data-testid="nav-test-pathname">{pathname}</code>
        </Text>
        <Text as="p">
          App instance:{' '}
          <code data-testid="nav-test-app-instance">{APP_INSTANCE_ID}</code>{' '}
          (changes only when the browser reloads the complete page)
        </Text>
      </Flex>

      <table style={{ marginTop: 16, borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={cellStyle}>Target</th>
            <th style={cellStyle}>BUI Link</th>
            <th style={cellStyle}>Core components Link</th>
            <th style={cellStyle}>HTML button with navigate()</th>
          </tr>
        </thead>
        <tbody>
          {PAGE_IDS.map(targetId => {
            const to = targets[targetId];
            const title = PAGE_TITLES[targetId];
            if (!to) {
              return (
                <tr key={targetId}>
                  <th style={cellStyle}>{title}</th>
                  <td style={cellStyle} colSpan={3}>
                    Route not available
                  </td>
                </tr>
              );
            }
            return (
              <tr key={targetId}>
                <th style={cellStyle}>
                  {title}
                  {targetId === pageId ? ' (current)' : ''}
                </th>
                <td style={cellStyle}>
                  <BuiLink
                    href={to}
                    data-testid={`nav-test-bui-link-${targetId}`}
                  >
                    {title}
                  </BuiLink>
                </td>
                <td style={cellStyle}>
                  <CoreLink
                    to={to}
                    data-testid={`nav-test-core-link-${targetId}`}
                  >
                    {title}
                  </CoreLink>
                </td>
                <td style={cellStyle}>
                  <button
                    type="button"
                    onClick={() => navigate(to)}
                    data-testid={`nav-test-html-button-${targetId}`}
                  >
                    {title}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Box>
  );
};
