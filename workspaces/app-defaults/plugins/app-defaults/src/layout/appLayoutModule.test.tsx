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
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import {
  AppDrawerContentBlueprint,
  type AppDrawerContent,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

import {
  appDrawerExtension,
  appDrawerModule,
  appLayoutExtension,
  appLayoutModule,
} from './appLayoutModule';

// Render the drawer contents handed to the application drawer so the wiring is
// observable without the drawer's own open/close behaviour.
jest.mock('@red-hat-developer-hub/backstage-plugin-app-react', () => ({
  ...jest.requireActual('@red-hat-developer-hub/backstage-plugin-app-react'),
  ApplicationDrawer: (props: {
    contents: AppDrawerContent[];
    children: React.ReactNode;
  }) => (
    <div data-testid="application-drawer">
      {props.children}
      {props.contents.map(content => (
        <div key={content.id} data-testid={`drawer-${content.id}`}>
          {content.element}
        </div>
      ))}
    </div>
  ),
}));

describe('appLayoutModule', () => {
  it('is an app module', () => {
    expect(appLayoutModule.pluginId).toBe('app');
  });

  it('keeps the drawer extension id that drawer contents attach to', () => {
    expect(JSON.parse(JSON.stringify(appLayoutExtension))).toMatchObject({
      kind: 'app-root-wrapper',
      name: 'drawer',
    });
  });

  it('keeps the deprecated aliases', () => {
    expect(appDrawerExtension).toBe(appLayoutExtension);
    expect(appDrawerModule).toBe(appLayoutModule);
  });

  it('wraps the app in the application drawer with the contributed contents', async () => {
    const helpDrawer = AppDrawerContentBlueprint.make({
      name: 'help',
      params: { id: 'help', element: <span>Help content</span> },
    });

    await renderInTestApp(<span>page content</span>, {
      features: [
        appLayoutModule,
        createFrontendModule({ pluginId: 'app', extensions: [helpDrawer] }),
      ],
    });

    const drawer = await screen.findByTestId('application-drawer');
    expect(drawer).toContainElement(screen.getByText('page content'));
    expect(screen.getByTestId('drawer-help')).toHaveTextContent('Help content');
  });
});
