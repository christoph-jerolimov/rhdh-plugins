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
import {
  createFrontendModule,
  createFrontendPlugin,
  createTranslationRef,
  createTranslationResource,
  PageBlueprint,
  SubPageBlueprint,
} from '@backstage/frontend-plugin-api';
import { mockApis, renderTestApp } from '@backstage/frontend-test-utils';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { appReactTranslations } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { localizedPageLayoutExtension } from './pageLayoutExtension';

// Newer Backstage versions let a page / sub-page define its title as a
// translation message selection (`TranslationRefTuple`), created by calling a
// translation ref with one of its keys, instead of a plain string. The
// blueprint resolves the selection before it reaches the page layout, so
// `LocalizedPageLayout` always receives a string: the plugin's own message in
// the selected language.

const reportsTranslationRef = createTranslationRef({
  id: 'reports',
  messages: {
    'page.title': 'Reports',
    'tabs.general': 'General',
    'tabs.exports': 'Exports',
    'create.title': 'Create',
  },
});

const reportsTranslations = createTranslationResource({
  ref: reportsTranslationRef,
  translations: {
    de: async () => ({
      default: {
        'page.title': 'Berichte',
        'tabs.general': 'Generell',
        'tabs.exports': 'Exporte',
        'create.title': 'Erstellen',
      },
    }),
  },
});

const reportsPlugin = createFrontendPlugin({
  pluginId: 'reports',
  extensions: [
    PageBlueprint.make({
      params: {
        path: '/reports',
        title: reportsTranslationRef('page.title'),
      },
    }),
    SubPageBlueprint.make({
      name: 'general',
      params: {
        path: 'general',
        title: reportsTranslationRef('tabs.general'),
        loader: async () => <div>general content</div>,
      },
    }),
    SubPageBlueprint.make({
      name: 'exports',
      params: {
        path: 'exports',
        title: reportsTranslationRef('tabs.exports'),
        loader: async () => <div>exports content</div>,
      },
    }),
    // A plain string title, translated by the app through `pageTabs.<title>`.
    SubPageBlueprint.make({
      name: 'templates',
      params: {
        path: 'templates',
        title: 'Templates',
        loader: async () => <div>templates content</div>,
      },
    }),
    PageBlueprint.make({
      name: 'create',
      params: {
        path: '/reports-create',
        title: reportsTranslationRef('create.title'),
        loader: async () => <div>create content</div>,
      },
    }),
  ],
});

const appModule = createFrontendModule({
  pluginId: 'app',
  extensions: [
    localizedPageLayoutExtension,
    TranslationBlueprint.make({
      name: 'reports',
      params: { resource: reportsTranslations },
    }),
    TranslationBlueprint.make({
      name: 'app-react',
      params: { resource: appReactTranslations },
    }),
  ],
});

function renderApp(options: { language: string; route: string }) {
  return renderTestApp({
    features: [reportsPlugin, appModule],
    initialRouteEntries: [options.route],
    apis: [
      mockApis.appLanguage({
        defaultLanguage: options.language,
        availableLanguages: ['en', 'de'],
      }),
    ],
  });
}

describe('LocalizedPageLayout with TranslationRefTuple titles', () => {
  it('renders the default messages of the selected translation keys', async () => {
    renderApp({ language: 'en', route: '/reports' });

    expect(
      await screen.findByRole('heading', { name: 'Reports' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('general content')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual([
      'General',
      'Exports',
      'Templates',
    ]);
  });

  it('renders the titles in the selected language', async () => {
    renderApp({ language: 'de', route: '/reports' });

    expect(
      await screen.findByRole('heading', { name: 'Berichte' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('general content')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual([
      // Translated by the plugin; the app's own `pageTabs.General`
      // (`Allgemein`) is not used since the layout only sees `Generell`.
      'Generell',
      'Exporte',
      // Plain string title, translated by the app via `pageTabs.Templates`.
      'Vorlagen',
    ]);
  });

  it('still applies the app title mapping to a resolved English title', async () => {
    // The resolved message `Create` matches the app's `pages.Create` key, which
    // renames the page to `Self-Service`.
    renderApp({ language: 'en', route: '/reports-create' });

    expect(await screen.findByText('create content')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Self-Service' }),
    ).toBeInTheDocument();
  });

  it('cannot apply the app title mapping once the plugin translated the title', async () => {
    // In German the layout receives `Erstellen`, which is not a `pages.*` key,
    // so the plugin's translation is shown instead of the app's `Self-Service`.
    renderApp({ language: 'de', route: '/reports-create' });

    expect(await screen.findByText('create content')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Erstellen' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Self-Service')).not.toBeInTheDocument();
  });
});
