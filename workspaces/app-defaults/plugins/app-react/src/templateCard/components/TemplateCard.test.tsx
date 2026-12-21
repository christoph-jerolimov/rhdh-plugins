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

import { RELATION_OWNED_BY } from '@backstage/catalog-model';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import type { TemplateEntityV1beta3 } from '@backstage/plugin-scaffolder-common';
import { fireEvent, screen, within } from '@testing-library/react';

import type { TemplateCardActionProps } from '../types';
import { TemplateCard, type TemplateCardProps } from './TemplateCard';

const mockUsePermission = jest.fn();

jest.mock('@backstage/plugin-permission-react', () => ({
  ...jest.requireActual('@backstage/plugin-permission-react'),
  usePermission: (...args: unknown[]) => mockUsePermission(...args),
}));

jest.mock('@backstage/plugin-catalog-react', () => ({
  ...jest.requireActual('@backstage/plugin-catalog-react'),
  FavoriteEntity: () => <span data-testid="favorite-entity" />,
}));

const createTemplate = (
  metadata: Partial<TemplateEntityV1beta3['metadata']> = {},
  overrides: Partial<TemplateEntityV1beta3> = {},
): TemplateEntityV1beta3 => ({
  apiVersion: 'scaffolder.backstage.io/v1beta3',
  kind: 'Template',
  metadata: { name: 'my-template', ...metadata },
  spec: { type: 'service', steps: [] },
  ...overrides,
});

const renderCard = (props: TemplateCardProps) =>
  renderInTestApp(<TemplateCard {...props} />, {
    mountedRoutes: {
      '/catalog/:namespace/:kind/:name': entityRouteRef,
    },
  });

describe('TemplateCard', () => {
  beforeEach(() => {
    mockUsePermission.mockReturnValue({ allowed: true, loading: false });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('title and type', () => {
    it('renders the template title and type in the header', async () => {
      await renderCard({
        template: createTemplate({ title: 'Create a Service' }),
      });

      const header = screen.getByTestId('template-card-header');
      expect(within(header).getByText('Create a Service')).toBeInTheDocument();
      expect(within(header).getByText('service')).toBeInTheDocument();
      expect(within(header).queryByText('my-template')).not.toBeInTheDocument();
    });

    it('falls back to the template name when there is no title', async () => {
      await renderCard({ template: createTemplate() });

      expect(
        within(screen.getByTestId('template-card-header')).getByText(
          'my-template',
        ),
      ).toBeInTheDocument();
    });

    it('links the detail button to the template entity page', async () => {
      await renderCard({ template: createTemplate() });

      const detailButton = screen.getByRole('button', {
        name: 'Show template entity details',
      });
      expect(within(detailButton).getByRole('link')).toHaveAttribute(
        'href',
        '/catalog/default/template/my-template',
      );
    });
  });

  describe('description', () => {
    it('renders the template description as markdown', async () => {
      await renderCard({
        template: createTemplate({
          description: 'Creates a **production ready** service',
        }),
      });

      const content = screen.getByTestId('template-card-content-container');
      expect(content).toHaveTextContent('Creates a production ready service');
      expect(within(content).getByText('production ready').tagName).toBe(
        'STRONG',
      );
      expect(screen.queryByText('No description')).not.toBeInTheDocument();
    });

    it('falls back to a translated placeholder when there is no description', async () => {
      await renderCard({ template: createTemplate() });

      expect(
        screen.getByTestId('template-card-content-container'),
      ).toHaveTextContent('No description');
    });
  });

  describe('tags and badges', () => {
    it('renders a chip for every tag', async () => {
      await renderCard({
        template: createTemplate({ tags: ['java', 'recommended'] }),
      });

      expect(
        screen.getByTestId('template-card-tag-chip-java'),
      ).toHaveTextContent('java');
      expect(
        screen.getByTestId('template-card-tag-chip-recommended'),
      ).toHaveTextContent('recommended');
    });

    it('renders no tag chips when the template has no tags', async () => {
      await renderCard({ template: createTemplate() });

      expect(
        screen.queryByTestId(/^template-card-tag-chip-/),
      ).not.toBeInTheDocument();
    });

    it('renders the time saved estimate from the annotation', async () => {
      await renderCard({
        template: createTemplate({
          annotations: { 'backstage.io/time-saved': 'PT2H' },
        }),
      });

      expect(
        within(screen.getByTestId('template-card-tags')).getByTestId(
          'time-saved-estimate',
        ),
      ).toBeInTheDocument();
    });

    it('renders contributed badges with the template, ordered by ascending priority', async () => {
      const badge = (label: string) => (props: { template: any }) =>
        (
          <span data-testid="badge">
            {label}:{props.template.metadata.name}
          </span>
        );

      await renderCard({
        template: createTemplate(),
        badges: [
          { component: badge('high'), priority: 20 },
          { component: badge('unset') },
          { component: badge('low'), priority: 10 },
          { component: badge('negative'), priority: -5 },
        ],
      });

      expect(
        within(screen.getByTestId('template-card-tags'))
          .getAllByTestId('badge')
          .map(el => el.textContent),
      ).toEqual([
        'negative:my-template',
        'unset:my-template',
        'low:my-template',
        'high:my-template',
      ]);
    });
  });

  describe('links', () => {
    it('does not render the links section without links', async () => {
      await renderCard({ template: createTemplate() });

      expect(
        screen.queryByTestId('template-card-links'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('template-card-separator--links'),
      ).not.toBeInTheDocument();
    });

    it('renders metadata links by title and falls back to the url', async () => {
      await renderCard({
        template: createTemplate({
          links: [
            { url: 'https://example.com/docs', title: 'Documentation' },
            { url: 'https://example.com/untitled' },
          ],
        }),
      });

      const links = screen.getByTestId('template-card-links');
      expect(
        within(links).getByRole('link', { name: /Documentation/ }),
      ).toHaveAttribute('href', 'https://example.com/docs');
      expect(
        within(links).getByRole('link', {
          name: /https:\/\/example\.com\/untitled/,
        }),
      ).toHaveAttribute('href', 'https://example.com/untitled');
    });

    it('renders additional links', async () => {
      await renderCard({
        template: createTemplate(),
        additionalLinks: [
          {
            icon: () => <span data-testid="extra-icon" />,
            text: 'Extra link',
            url: 'https://example.com/extra',
          },
        ],
      });

      const item = screen.getByTestId('template-card-links--item');
      expect(
        within(item).getByRole('link', { name: /Extra link/ }),
      ).toHaveAttribute('href', 'https://example.com/extra');
      expect(within(item).getByTestId('extra-icon')).toBeInTheDocument();
    });
  });

  describe('owner', () => {
    it('renders the owners from the ownedBy relations', async () => {
      await renderCard({
        template: createTemplate(
          {},
          {
            relations: [
              { type: RELATION_OWNED_BY, targetRef: 'group:default/team-a' },
            ],
          },
        ),
      });

      const owner = screen.getByTestId('template-card-actions--ownedby');
      expect(within(owner).getByRole('link')).toHaveTextContent('team-a');
    });

    it('renders no owner when there are no ownedBy relations', async () => {
      await renderCard({ template: createTemplate() });

      expect(
        screen.getByTestId('template-card-actions--ownedby'),
      ).toBeEmptyDOMElement();
    });
  });

  describe('action', () => {
    it('checks the scaffolder task create permission', async () => {
      await renderCard({ template: createTemplate() });

      expect(mockUsePermission).toHaveBeenCalledWith({
        permission: expect.objectContaining({ name: 'scaffolder.task.create' }),
      });
    });

    it('renders the choose button and selects the template on click', async () => {
      const onSelected = jest.fn();
      await renderCard({ template: createTemplate(), onSelected });

      const button = screen.getByTestId('template-card-actions--create');
      expect(button).toHaveTextContent('Choose');

      fireEvent.click(button);
      expect(onSelected).toHaveBeenCalledTimes(1);
    });

    it('hides the choose button when the user may not create tasks', async () => {
      mockUsePermission.mockReturnValue({ allowed: false, loading: false });
      await renderCard({ template: createTemplate() });

      expect(
        screen.queryByTestId('template-card-actions--create'),
      ).not.toBeInTheDocument();
    });

    it('renders the action override instead of the choose button', async () => {
      const onSelected = jest.fn();
      const ActionOverride = (props: TemplateCardActionProps) => (
        <button
          data-testid="custom-action"
          disabled={!props.canCreateTask}
          onClick={props.onSelected}
        >
          Launch {(props.template as any).metadata.name}
        </button>
      );

      await renderCard({
        template: createTemplate(),
        onSelected,
        actionOverride: ActionOverride,
      });

      expect(
        screen.queryByTestId('template-card-actions--create'),
      ).not.toBeInTheDocument();
      const action = screen.getByTestId('custom-action');
      expect(action).toHaveTextContent('Launch my-template');
      expect(action).toBeEnabled();

      fireEvent.click(action);
      expect(onSelected).toHaveBeenCalledTimes(1);
    });

    it('still renders the action override without permission and tells it so', async () => {
      mockUsePermission.mockReturnValue({ allowed: false, loading: false });
      const ActionOverride = (props: TemplateCardActionProps) => (
        <button data-testid="custom-action" disabled={!props.canCreateTask}>
          Launch
        </button>
      );

      await renderCard({
        template: createTemplate(),
        actionOverride: ActionOverride,
      });

      expect(screen.getByTestId('custom-action')).toBeDisabled();
    });
  });
});
