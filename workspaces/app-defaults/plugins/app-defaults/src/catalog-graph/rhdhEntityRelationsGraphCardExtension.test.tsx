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
import type { Entity } from '@backstage/catalog-model';
import { coreExtensionData } from '@backstage/frontend-plugin-api';
import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { Direction } from '@backstage/plugin-catalog-graph';
import { EntityCardBlueprint } from '@backstage/plugin-catalog-react/alpha';

import { makeRhdhEntityRelationsGraphCardExtension } from './rhdhEntityRelationsGraphCardExtension';

const mockEntityCatalogGraphCard = jest.fn(
  (_props: Record<string, unknown>) => <div data-testid="graph-card" />,
);

jest.mock('@backstage/plugin-catalog-graph', () => ({
  ...jest.requireActual('@backstage/plugin-catalog-graph'),
  EntityCatalogGraphCard: (props: Record<string, unknown>) =>
    mockEntityCatalogGraphCard(props),
}));

const componentEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'demo' },
} as Entity;

const apiEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'API',
  metadata: { name: 'demo-api' },
} as Entity;

const makeExtension = (defaultDirection?: Direction) =>
  makeRhdhEntityRelationsGraphCardExtension({
    name: 'test-relations',
    attachTo: { id: 'entity-content:catalog/overview', input: 'cards' },
    filter: entity => entity.kind === 'Component',
    type: 'content',
    defaultDirection,
  });

/** Renders the card and returns the props forwarded to EntityCatalogGraphCard. */
const renderCard = async (
  extension: ReturnType<typeof makeExtension>,
  config?: Record<string, unknown>,
) => {
  const tester = createExtensionTester(
    extension,
    config ? { config: config as any } : undefined,
  );
  await renderInTestApp(tester.get(coreExtensionData.reactElement));
  await screen.findByTestId('graph-card');
  return mockEntityCatalogGraphCard.mock.calls.at(-1)![0];
};

describe('makeRhdhEntityRelationsGraphCardExtension', () => {
  afterEach(() => jest.clearAllMocks());

  it('creates an entity card with the given name and attachment', () => {
    const spec = JSON.parse(JSON.stringify(makeExtension()));

    expect(spec).toMatchObject({
      kind: 'entity-card',
      name: 'test-relations',
      attachTo: { id: 'entity-content:catalog/overview', input: 'cards' },
    });
  });

  it('outputs the given entity filter and card type', () => {
    const tester = createExtensionTester(makeExtension());

    const filter = tester.get(EntityCardBlueprint.dataRefs.filterFunction);
    expect(filter?.(componentEntity)).toBe(true);
    expect(filter?.(apiEntity)).toBe(false);
    expect(tester.get(EntityCardBlueprint.dataRefs.type)).toBe('content');
  });

  it('renders the graph card 400px high without a title or direction by default', async () => {
    const props = await renderCard(makeExtension());

    expect(props.height).toBe(400);
    expect(props.title).toBeUndefined();
    expect(props).not.toHaveProperty('direction');
  });

  it('forwards the configured title, height and graph options', async () => {
    const props = await renderCard(makeExtension(), {
      title: 'System relations',
      height: 600,
      kinds: ['component', 'api'],
      relations: ['dependsOn', 'dependencyOf'],
      maxDepth: 2,
      unidirectional: false,
      mergeRelations: true,
      showArrowHeads: true,
      relationPairs: [['dependsOn', 'dependencyOf']],
      zoom: 'enable-on-click',
      curve: 'curveMonotoneX',
    });

    expect(props).toMatchObject({
      title: 'System relations',
      height: 600,
      kinds: ['component', 'api'],
      relations: ['dependsOn', 'dependencyOf'],
      maxDepth: 2,
      unidirectional: false,
      mergeRelations: true,
      showArrowHeads: true,
      relationPairs: [['dependsOn', 'dependencyOf']],
      zoom: 'enable-on-click',
      curve: 'curveMonotoneX',
    });
  });

  it('forwards a configured direction when there is no default direction', async () => {
    const props = await renderCard(makeExtension(), {
      direction: Direction.RIGHT_LEFT,
    });

    expect(props.direction).toBe(Direction.RIGHT_LEFT);
  });

  it('applies the default direction when none is configured', async () => {
    const props = await renderCard(makeExtension(Direction.TOP_BOTTOM));

    expect(props.direction).toBe(Direction.TOP_BOTTOM);
  });

  it('prefers the configured direction over the default direction', async () => {
    const props = await renderCard(makeExtension(Direction.TOP_BOTTOM), {
      direction: Direction.LEFT_RIGHT,
    });

    expect(props.direction).toBe(Direction.LEFT_RIGHT);
  });

  it('rejects config that does not match the schema', () => {
    expect(() =>
      createExtensionTester(makeExtension(), {
        config: { height: 'tall' } as any,
      }).get(coreExtensionData.reactElement),
    ).toThrow(/height/);
    expect(() =>
      createExtensionTester(makeExtension(), {
        config: { direction: 'sideways' } as any,
      }).get(coreExtensionData.reactElement),
    ).toThrow(/direction/);
  });
});
