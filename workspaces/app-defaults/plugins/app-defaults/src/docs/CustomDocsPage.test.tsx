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

import { act, screen } from '@testing-library/react';
import { mockApis, renderInTestApp } from '@backstage/frontend-test-utils';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import catalogImportPlugin from '@backstage/plugin-catalog-import/alpha';
import { usePermission } from '@backstage/plugin-permission-react';
import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';

import { appDefaultsTranslationRef } from '../translations/ref';
import { CustomDocsPage } from './CustomDocsPage';

jest.mock('@backstage/plugin-permission-react', () => ({
  ...jest.requireActual('@backstage/plugin-permission-react'),
  usePermission: jest.fn(),
}));

const mockUsePermission = usePermission as jest.Mock;

const translation = mockApis
  .translation()
  .getTranslation(appDefaultsTranslationRef);
if (!translation.ready) {
  throw new Error('Default app-defaults messages are not available');
}
const { t } = translation;

const catalogApiWith = (count: number) => ({
  getEntityFacets: jest.fn().mockResolvedValue({
    facets: { kind: count > 0 ? [{ value: 'Component', count }] : [] },
  }),
});

const renderPage = (
  catalogApi: ReturnType<typeof catalogApiWith>,
  options: { withImportPage?: boolean } = {},
) =>
  // The catalog request settles while the test app is still mounting, so the
  // whole render is wrapped in act().
  act(async () => {
    await renderInTestApp(
      <CustomDocsPage>Original page content</CustomDocsPage>,
      {
        apis: [[catalogApiRef, catalogApi as any]],
        mountedRoutes: options.withImportPage
          ? { '/catalog-import': catalogImportPlugin.routes.importPage }
          : undefined,
      },
    );
  });

beforeEach(() => {
  mockUsePermission.mockReturnValue({ loading: false, allowed: true });
});

afterEach(() => {
  jest.clearAllMocks();
});

describe('CustomDocsPage', () => {
  it('renders the page when entities with a TechDocs annotation exist', async () => {
    const catalogApi = catalogApiWith(3);

    await renderPage(catalogApi);

    expect(
      await screen.findByText('Original page content'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(t('docs.emptyState.title')),
    ).not.toBeInTheDocument();
    expect(catalogApi.getEntityFacets).toHaveBeenCalledWith({
      facets: ['kind'],
      filter: {
        'metadata.annotations.backstage.io/techdocs-ref': CATALOG_FILTER_EXISTS,
      },
    });
  });

  it('renders the translated docs empty state instead of the page', async () => {
    await renderPage(catalogApiWith(0));

    expect(
      await screen.findByText('No documentation available'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('docs.emptyState.description')),
    ).toBeInTheDocument();
    expect(screen.queryByText('Original page content')).not.toBeInTheDocument();
  });

  it('links to the catalog import page with the translated button title', async () => {
    await renderPage(catalogApiWith(0), { withImportPage: true });

    expect(
      await screen.findByRole('link', { name: 'Register a component' }),
    ).toHaveAttribute('href', '/catalog-import');
  });

  it('hides the import button when the catalog import page is not installed', async () => {
    await renderPage(catalogApiWith(0));

    await screen.findByText(t('docs.emptyState.title'));
    expect(
      screen.queryByText(t('docs.emptyState.importButtonTitle')),
    ).not.toBeInTheDocument();
  });

  it('hides the import button when the user may not create entities', async () => {
    mockUsePermission.mockReturnValue({ loading: false, allowed: false });

    await renderPage(catalogApiWith(0), { withImportPage: true });

    await screen.findByText(t('docs.emptyState.title'));
    expect(
      screen.queryByText(t('docs.emptyState.importButtonTitle')),
    ).not.toBeInTheDocument();
  });
});
