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

import { render, screen } from '@testing-library/react';
import type { EntityContentLayoutProps } from '@backstage/plugin-catalog-react/alpha';

import { EntityDependenciesLayout } from './entityDependenciesLayout';

type Card = EntityContentLayoutProps['cards'][number];

// `type` is a plain string here since the layout also has to place cards of
// types it does not know (anything but `info` and `content`).
const card = (id: string, type?: string): Card => ({
  ...(type ? { type: type as Card['type'] } : {}),
  element: <div data-testid={id}>{id}</div>,
});

// The grid cell (`Grid item`) wrapping a rendered card.
const cellOf = (id: string) => screen.getByTestId(id).parentElement!;

// jsdom drops grid shorthands like `1 / -1` from computed styles, so read the
// emotion rules generated for the element instead.
function cssOf(element: HTMLElement): string {
  const className = [...element.classList].find(c => c.startsWith('css-'));
  return [...document.styleSheets]
    .flatMap(sheet => [...sheet.cssRules])
    .map(rule => rule.cssText)
    .filter(text => text.includes(`.${className} `))
    .join('\n');
}

describe('EntityDependenciesLayout', () => {
  it('renders every card', () => {
    render(
      <EntityDependenciesLayout
        cards={[
          card('graph', 'info'),
          card('list'),
          card('content', 'content'),
          card('summary', 'summary'),
        ]}
      />,
    );

    ['graph', 'list', 'content', 'summary'].forEach(id =>
      expect(screen.getByTestId(id)).toBeInTheDocument(),
    );
  });

  it('groups the info cards into one shared column', () => {
    render(
      <EntityDependenciesLayout
        cards={[card('graph', 'info'), card('extra', 'info'), card('list')]}
      />,
    );

    // Both info cards live in the same nested grid, the list card does not.
    const infoColumn = cellOf('graph').parentElement!;
    expect(cellOf('extra').parentElement).toBe(infoColumn);
    expect(infoColumn).not.toContainElement(screen.getByTestId('list'));
  });

  it('puts info and list cards side by side on wide containers', () => {
    render(
      <EntityDependenciesLayout
        cards={[card('graph', 'info'), card('list')]}
      />,
    );

    const infoColumn = cellOf('graph').parentElement!.parentElement!;
    expect(cssOf(infoColumn)).toMatch(
      /@container \(min-width: 1400px\) \{\s*\.css-\w+ \{ grid-column: 1\/span 6;/,
    );
    expect(cssOf(cellOf('list'))).toMatch(
      /@container \(min-width: 1400px\) \{\s*\.css-\w+ \{ grid-column: 7\/-1;/,
    );
  });

  it('renders cards without a type and content cards as list cards', () => {
    render(
      <EntityDependenciesLayout
        cards={[card('graph', 'info'), card('a'), card('b', 'content')]}
      />,
    );

    expect(cellOf('a').parentElement).toBe(cellOf('b').parentElement);
    expect(cellOf('a').className).toBe(cellOf('b').className);
  });

  it('lets list cards span the full width when there are no info cards', () => {
    render(<EntityDependenciesLayout cards={[card('a'), card('b')]} />);

    expect(cssOf(cellOf('a'))).toContain('grid-column: 1/-1;');
    expect(cssOf(cellOf('a'))).not.toContain('@container');
    expect(cellOf('b').className).toBe(cellOf('a').className);
  });

  it('renders cards of other types after the info and list cards', () => {
    render(
      <EntityDependenciesLayout
        cards={[
          card('summary', 'summary'),
          card('list'),
          card('graph', 'info'),
        ]}
      />,
    );

    const order = screen
      .getAllByTestId(/graph|list|summary/)
      .map(el => el.dataset.testid);
    expect(order).toEqual(['graph', 'list', 'summary']);
    expect(cssOf(cellOf('summary'))).toContain('grid-column: 1/-1;');
  });

  it('renders an empty grid without cards', () => {
    const { container } = render(<EntityDependenciesLayout cards={[]} />);

    expect(container.firstElementChild).toBeEmptyDOMElement();
  });
});
