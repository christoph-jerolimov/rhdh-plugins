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

import { Grid } from './Grid';
import { EntityPageGrid } from './EntityPageGrid';
import { legacyTabLoader } from './legacyTabLoader';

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

describe('Grid', () => {
  it('renders a 12 column grid container', () => {
    render(
      <Grid container data-testid="grid">
        <span>child</span>
      </Grid>,
    );

    const grid = screen.getByTestId('grid');
    expect(grid).toHaveStyle({ display: 'grid' });
    expect(grid).toHaveStyle({
      gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
    });
    expect(screen.getByText('child')).toBeInTheDocument();
  });

  it('renders an item spanning the full width by default', () => {
    render(<Grid data-testid="item">child</Grid>);

    expect(cssOf(screen.getByTestId('item'))).toContain('grid-column: 1/-1;');
  });

  it('turns a numeric column config into a span', () => {
    render(
      <Grid item data-testid="item" sx={{ gridColumn: { xs: 6 } }}>
        child
      </Grid>,
    );

    expect(cssOf(screen.getByTestId('item'))).toContain('grid-column: span 6;');
  });

  it('applies the wider column configs through container queries', () => {
    render(
      <Grid item data-testid="item" sx={{ gridColumn: { xs: 12, md: 4 } }}>
        child
      </Grid>,
    );

    const css = cssOf(screen.getByTestId('item'));
    expect(css).toContain('grid-column: span 12;');
    expect(css).toMatch(
      /@container \(min-width: 900px\) \{\s*\.css-\w+ \{ grid-column: span 4; \}/,
    );
  });

  it('keeps a string column config as-is', () => {
    render(
      <Grid item data-testid="item" sx={{ gridColumn: { xs: '1 / span 4' } }}>
        child
      </Grid>,
    );

    expect(cssOf(screen.getByTestId('item'))).toContain(
      'grid-column: 1/span 4;',
    );
  });

  it('keeps the other sx rules of an item', () => {
    render(
      <Grid item data-testid="item" sx={{ gridColumn: { xs: 6 }, minWidth: 0 }}>
        child
      </Grid>,
    );

    expect(screen.getByTestId('item')).toHaveStyle({ minWidth: 0 });
  });

  it('renders nothing when it is neither a container nor an item', () => {
    const { container } = render(<Grid item={false}>child</Grid>);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('EntityPageGrid', () => {
  it('wraps its children in a grid container', () => {
    render(
      <EntityPageGrid>
        <span data-testid="child">child</span>
      </EntityPageGrid>,
    );

    expect(screen.getByTestId('child').parentElement).toHaveStyle({
      display: 'grid',
    });
  });
});

describe('legacyTabLoader', () => {
  it('lazily loads the content and renders it inside the entity page grid', async () => {
    const importContent = jest.fn(async () => ({
      Content: () => <span data-testid="content">tab content</span>,
    }));

    const loader = legacyTabLoader(importContent);
    expect(importContent).not.toHaveBeenCalled();

    render(await loader());

    expect(importContent).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('content').parentElement).toHaveStyle({
      display: 'grid',
    });
  });
});
