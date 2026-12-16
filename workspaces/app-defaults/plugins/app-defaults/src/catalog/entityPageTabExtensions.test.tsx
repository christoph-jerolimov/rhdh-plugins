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

import { Fragment } from 'react';
import { screen } from '@testing-library/react';
import type { Entity } from '@backstage/catalog-model';
import {
  coreExtensionData,
  createTranslationRef,
  type ExtensionDefinition,
} from '@backstage/frontend-plugin-api';
import {
  createExtensionTester,
  mockApis,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  EntityCardBlueprint,
  EntityContentBlueprint,
  EntityContentLayoutBlueprint,
} from '@backstage/plugin-catalog-react/alpha';

import { entityDependenciesContentExtension } from './entityDependenciesContentExtension';
import { entityPageTabExtensions } from './entityPageTabExtensions';

jest.mock('./entityPage/DiagramTabContent', () => ({
  DiagramTabContent: () => <div data-testid="diagram-tab-content" />,
}));

const entityOf = (kind: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind,
  metadata: { name: 'demo' },
});

// The extensions are installed through the catalog plugin override, so give
// them the namespace they get there.
const inCatalog = <T extends object>(extension: T): T =>
  Object.assign({ namespace: 'catalog' }, extension);

const specOf = (extension: unknown): { kind: string; name: string } =>
  JSON.parse(JSON.stringify(extension));

const systemDiagramTab = entityPageTabExtensions.find(
  extension => specOf(extension).name === 'rhdh-system-diagram',
) as ExtensionDefinition;

const dependencyCard = (name: string, type?: 'info' | 'content') =>
  EntityCardBlueprint.make({
    name,
    attachTo: {
      id: 'entity-content:catalog/rhdh-component-dependencies',
      input: 'cards',
    },
    params: {
      type,
      loader: async () => <div data-testid={`card-${name}`}>{name}</div>,
    },
  });

describe('entityPageTabExtensions', () => {
  it('registers the dependencies and the system diagram tab', () => {
    expect(
      entityPageTabExtensions.map(specOf).map(e => `${e.kind}:${e.name}`),
    ).toEqual([
      'entity-content:rhdh-component-dependencies',
      'entity-content:rhdh-system-diagram',
    ]);
  });

  describe('system diagram tab', () => {
    it('provides its title and path', () => {
      const tester = createExtensionTester(inCatalog(systemDiagramTab));

      expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe(
        'System Diagram',
      );
      expect(tester.get(coreExtensionData.routePath)).toBe('/system');
      // A plain string title has no translation selection attached.
      expect(tester.get(coreExtensionData.titleTranslation)).toBeUndefined();
    });

    it('lets the title be overridden through config', () => {
      const tester = createExtensionTester(inCatalog(systemDiagramTab), {
        config: { title: 'Architecture' },
      });

      expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe(
        'Architecture',
      );
    });

    it('is only shown for systems', () => {
      const filter = createExtensionTester(inCatalog(systemDiagramTab)).get(
        EntityContentBlueprint.dataRefs.filterFunction,
      ) as (entity: Entity) => boolean;

      expect(filter(entityOf('System'))).toBe(true);
      expect(filter(entityOf('Component'))).toBe(false);
    });

    it('renders the diagram inside the entity page grid', async () => {
      const tester = createExtensionTester(inCatalog(systemDiagramTab));

      await renderInTestApp(tester.reactElement());

      expect(
        (await screen.findByTestId('diagram-tab-content')).parentElement,
      ).toHaveStyle({ display: 'grid' });
    });
  });

  describe('dependencies tab', () => {
    it('provides its title and path', () => {
      const tester = createExtensionTester(
        inCatalog(entityDependenciesContentExtension),
      );

      expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe(
        'Dependencies',
      );
      expect(tester.get(coreExtensionData.routePath)).toBe('/dependencies');
    });

    it('is only shown for components', () => {
      const filter = createExtensionTester(
        inCatalog(entityDependenciesContentExtension),
      ).get(EntityContentBlueprint.dataRefs.filterFunction)!;

      expect(filter(entityOf('Component'))).toBe(true);
      expect(filter(entityOf('System'))).toBe(false);
    });

    it('renders the attached cards in the default dependencies layout', async () => {
      const tester = createExtensionTester(
        inCatalog(entityDependenciesContentExtension),
      )
        .add(dependencyCard('graph', 'info'))
        .add(dependencyCard('depends-on'));

      await renderInTestApp(
        <EntityProvider entity={entityOf('Component')}>
          {tester.reactElement()}
        </EntityProvider>,
      );

      expect(await screen.findByTestId('card-graph')).toBeInTheDocument();
      expect(await screen.findByTestId('card-depends-on')).toBeInTheDocument();
    });

    it('prefers an attached layout that matches the entity', async () => {
      const customLayout = EntityContentLayoutBlueprint.make({
        name: 'custom',
        attachTo: {
          id: 'entity-content:catalog/rhdh-component-dependencies',
          input: 'layouts',
        },
        params: {
          filter: { kind: 'component' },
          loader: async () => props =>
            (
              <div data-testid="custom-layout">
                {props.cards.map((card, index) => (
                  <Fragment key={card.element.key ?? index}>
                    {card.element}
                  </Fragment>
                ))}
              </div>
            ),
        },
      });

      const tester = createExtensionTester(
        inCatalog(entityDependenciesContentExtension),
      )
        .add(customLayout)
        .add(dependencyCard('depends-on'));

      await renderInTestApp(
        <EntityProvider entity={entityOf('Component')}>
          {tester.reactElement()}
        </EntityProvider>,
      );

      expect(await screen.findByTestId('custom-layout')).toContainElement(
        await screen.findByTestId('card-depends-on'),
      );
    });
  });

  describe('titles defined as TranslationRefTuple', () => {
    // Newer Backstage versions accept a translation message selection as the
    // tab title. The blueprint still provides a resolved string title (which
    // is what `LocalizedEntityHeaderLayout` receives) and additionally the
    // selection itself, which the catalog entity page uses to follow the
    // selected language.
    const tabsTranslationRef = createTranslationRef({
      id: 'test-tabs',
      messages: { 'tabs.reports': 'Reports' },
    });

    const translatedTab = EntityContentBlueprint.make({
      name: 'reports',
      params: {
        path: '/reports',
        title: tabsTranslationRef('tabs.reports'),
        loader: async () => <div />,
      },
    });

    it('provides the resolved title and the translation selection', () => {
      const tester = createExtensionTester(translatedTab, {
        apis: [mockApis.translation()],
      });

      expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe('Reports');
      expect(tester.get(coreExtensionData.titleTranslation)).toMatchObject({
        key: 'tabs.reports',
      });
      expect(tester.get(coreExtensionData.titleTranslation)?.ref).toBe(
        tabsTranslationRef,
      );
    });

    it('lets a configured title replace the static title', () => {
      const tester = createExtensionTester(translatedTab, {
        config: { title: 'Custom' },
        apis: [mockApis.translation()],
      });

      expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe('Custom');
    });
  });
});
