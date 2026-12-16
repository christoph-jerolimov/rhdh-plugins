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
import { mockApis, renderTestApp } from '@backstage/frontend-test-utils';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import type { JsonObject } from '@backstage/types';
import { appReactTranslations } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { localizedPageLayoutExtension } from '../pageLayout/pageLayoutExtension';
import { learningPathsModule } from './learningPathsModule';

jest.mock('./components/LearningPathsPage', () => ({
  LearningPathsPage: () => <div data-testid="learning-paths-page" />,
}));

// The app parts that localize a page title: the localized page layout and the
// app-react translations holding the `pages.<title>` messages.
const localizationModule = createFrontendModule({
  pluginId: 'app',
  extensions: [
    localizedPageLayoutExtension,
    TranslationBlueprint.make({
      name: 'app-react',
      params: { resource: appReactTranslations },
    }),
  ],
});

function renderPage(options: { language?: string; config?: JsonObject } = {}) {
  return renderTestApp({
    features: [learningPathsModule, localizationModule],
    initialRouteEntries: ['/learning-paths'],
    config: options.config,
    apis: [
      mockApis.appLanguage({
        defaultLanguage: options.language ?? 'en',
        availableLanguages: ['en', 'de'],
      }),
    ],
  });
}

describe('learningPathsModule', () => {
  it('is an app module', () => {
    expect(learningPathsModule.pluginId).toBe('app');
  });

  it('renders the page with its title at /learning-paths', async () => {
    renderPage();

    expect(
      await screen.findByTestId('learning-paths-page'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Learning Paths' }),
    ).toBeInTheDocument();
  });

  it('localizes the title through the app page layout', async () => {
    renderPage({ language: 'de' });

    expect(
      await screen.findByRole('heading', { name: 'Lernpfade' }),
    ).toBeInTheDocument();
  });

  it('lets the title be overridden through config', async () => {
    renderPage({
      config: {
        app: {
          extensions: [
            { 'page:app/learning-paths': { config: { title: 'Trainings' } } },
          ],
        },
      },
    });

    expect(
      await screen.findByRole('heading', { name: 'Trainings' }),
    ).toBeInTheDocument();
  });
});
