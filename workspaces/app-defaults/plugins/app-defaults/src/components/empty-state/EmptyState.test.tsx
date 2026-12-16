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
import { renderInTestApp } from '@backstage/frontend-test-utils';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders the title and description', async () => {
    await renderInTestApp(
      <EmptyState
        title="No templates available"
        description="There are no software templates yet."
      />,
    );

    expect(screen.getByText('No templates available')).toBeInTheDocument();
    expect(
      screen.getByText('There are no software templates yet.'),
    ).toBeInTheDocument();
  });

  it('renders the support button next to the optional action', async () => {
    await renderInTestApp(
      <EmptyState
        title="Empty title"
        description="Empty description"
        action={<a href="/catalog-import">Register a component</a>}
      />,
      { config: { app: { support: { url: 'https://support.example.com' } } } },
    );

    expect(
      screen.getByRole('link', { name: 'Register a component' }),
    ).toHaveAttribute('href', '/catalog-import');
    expect(screen.getByRole('link', { name: 'Support' })).toHaveAttribute(
      'href',
      'https://support.example.com',
    );
  });

  it('renders only the support button when no action is given', async () => {
    await renderInTestApp(
      <EmptyState title="Empty title" description="Empty description" />,
    );

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent('Support');
  });

  it('hides the decorative illustration from assistive technology', async () => {
    const { container } = await renderInTestApp(
      <EmptyState title="Empty title" description="Empty description" />,
    );

    const illustration = container.querySelector('[aria-hidden="true"]');
    expect(illustration).toBeInTheDocument();
    expect(illustration).not.toHaveTextContent('Empty title');
  });
});
