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

import type { ReactNode } from 'react';
import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import type { Entity } from '@backstage/catalog-model';
import { EntityProvider } from '@backstage/plugin-catalog-react';

import { DiagramTabContent } from './DiagramTabContent';

const graphCard = jest.fn((props: { title?: string }) => (
  <div data-testid="graph-card">{props.title}</div>
));

jest.mock('@backstage/plugin-catalog-graph', () => ({
  Direction: { TOP_BOTTOM: 'TB' },
  EntityCatalogGraphCard: (props: { title?: string }) => graphCard(props),
}));

const renderFor = (kind: string, children: ReactNode) => {
  const entity: Entity = {
    apiVersion: 'backstage.io/v1alpha1',
    kind,
    metadata: { name: 'demo' },
  };
  return renderInTestApp(
    <EntityProvider entity={entity}>{children}</EntityProvider>,
  );
};

describe('DiagramTabContent', () => {
  beforeEach(() => graphCard.mockClear());

  it('renders the system diagram graph card for a system', async () => {
    renderFor('System', <DiagramTabContent />);

    expect(await screen.findByTestId('graph-card')).toHaveTextContent(
      'System Diagram',
    );
    expect(graphCard).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'System Diagram',
        direction: 'TB',
        height: 700,
        unidirectional: false,
        relations: expect.arrayContaining(['partOf', 'hasPart', 'dependsOn']),
      }),
    );
  });

  it('renders nothing for other entity kinds', async () => {
    renderFor(
      'Component',
      <>
        <DiagramTabContent />
        <span>after</span>
      </>,
    );

    expect(await screen.findByText('after')).toBeInTheDocument();
    expect(screen.queryByTestId('graph-card')).not.toBeInTheDocument();
  });
});
