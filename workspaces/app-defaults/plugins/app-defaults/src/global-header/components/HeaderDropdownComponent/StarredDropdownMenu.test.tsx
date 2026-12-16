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
import userEvent from '@testing-library/user-event';
import {
  useStarredEntities,
  useEntityPresentation,
} from '@backstage/plugin-catalog-react';
import { renderInTestApp } from '@backstage/test-utils';

import { StarredDropdownMenu } from './StarredDropdownMenu';

jest.mock('@backstage/plugin-catalog-react', () => ({
  useStarredEntities: jest.fn(),
  useEntityPresentation: jest.fn(),
}));

jest.mock('../../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const mockStarred = (
  entityRefs: string[],
  toggleStarredEntity: jest.Mock = jest.fn(),
) =>
  (useStarredEntities as jest.Mock).mockReturnValue({
    starredEntities: new Set(entityRefs),
    toggleStarredEntity,
    isStarredEntity: jest.fn(),
  });

describe('StarredDropdownMenu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStarred([]);
    (useEntityPresentation as jest.Mock).mockImplementation(
      (entityRef: string) => ({
        Icon: () => <svg data-testid="entity-icon" />,
        primaryTitle: `Title of ${entityRef}`,
        secondaryTitle: `Secondary of ${entityRef}`,
      }),
    );
  });

  it('renders the translated empty state when nothing is starred', async () => {
    await renderInTestApp(<StarredDropdownMenu handleClose={jest.fn()} />);

    expect(
      screen.getByRole('heading', { name: 'No starred items yet' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Click the star icon next to an entity's name to save it here for quick access.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Your starred items')).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  it('renders the section title and one item per starred entity', async () => {
    mockStarred(['component:default/my-service', 'api:team-a/my-api']);

    await renderInTestApp(<StarredDropdownMenu handleClose={jest.fn()} />);

    expect(screen.getByText('Your starred items')).toBeInTheDocument();
    expect(screen.queryByText('No starred items yet')).not.toBeInTheDocument();

    const items = screen.getAllByRole('menuitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Title of component:default/my-service');
    expect(items[0]).toHaveTextContent('COMPONENT');
    expect(items[0]).toHaveAttribute(
      'href',
      '/catalog/default/component/my-service',
    );
    expect(items[1]).toHaveTextContent('Title of api:team-a/my-api');
    expect(items[1]).toHaveTextContent('API');
    expect(items[1]).toHaveAttribute('href', '/catalog/team-a/api/my-api');
    expect(screen.getAllByTestId('entity-icon')).toHaveLength(2);
  });

  it('falls back to the secondary title when there is no primary title', async () => {
    mockStarred(['component:default/my-service']);
    (useEntityPresentation as jest.Mock).mockReturnValue({
      Icon: undefined,
      primaryTitle: '',
      secondaryTitle: 'component:default/my-service',
    });

    await renderInTestApp(<StarredDropdownMenu handleClose={jest.fn()} />);

    expect(screen.getByRole('menuitem')).toHaveTextContent(
      'component:default/my-service',
    );
    expect(screen.queryByTestId('entity-icon')).not.toBeInTheDocument();
  });

  it('calls handleClose when a starred item is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = jest.fn();
    const toggleStarredEntity = jest.fn();
    mockStarred(['component:default/my-service'], toggleStarredEntity);

    await renderInTestApp(<StarredDropdownMenu handleClose={handleClose} />);
    await user.click(screen.getByRole('menuitem'));

    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(toggleStarredEntity).not.toHaveBeenCalled();
  });

  it('unstars the entity without closing when the remove button is clicked', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const handleClose = jest.fn();
    const toggleStarredEntity = jest.fn();
    mockStarred(
      ['component:default/my-service', 'api:team-a/my-api'],
      toggleStarredEntity,
    );

    await renderInTestApp(<StarredDropdownMenu handleClose={handleClose} />);
    const removeButtons = screen.getAllByLabelText('Remove from list');
    expect(removeButtons).toHaveLength(2);
    await user.click(removeButtons[1]);

    expect(toggleStarredEntity).toHaveBeenCalledTimes(1);
    expect(toggleStarredEntity).toHaveBeenCalledWith('api:team-a/my-api');
    expect(handleClose).not.toHaveBeenCalled();
  });
});
