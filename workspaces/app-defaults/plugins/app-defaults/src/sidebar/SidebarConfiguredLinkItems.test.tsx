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
import userEvent from '@testing-library/user-event';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import {
  SidebarOpenStateProvider,
  SidebarSubmenu,
} from '@backstage/core-components';

import type { SidebarModelItem } from './buildSidebarModel';
import {
  SidebarConfiguredItem,
  SidebarConfiguredSubmenuItem,
} from './SidebarConfiguredLinkItems';

const Icon = () => <svg data-testid="item-icon" />;

const item = (overrides: Partial<SidebarModelItem>): SidebarModelItem => ({
  id: 'docs',
  title: 'Docs',
  priority: 0,
  ...overrides,
});

// Sidebar items only render their text and children while the sidebar is open.
const inOpenSidebar = (children: ReactNode) => (
  <SidebarOpenStateProvider value={{ isOpen: true, setOpen: () => {} }}>
    {children}
  </SidebarOpenStateProvider>
);

describe('SidebarConfiguredItem', () => {
  it('renders the given text as an internal link', async () => {
    await renderInTestApp(
      inOpenSidebar(
        <SidebarConfiguredItem
          icon={Icon}
          text="Dokumentation"
          item={item({ to: '/docs' })}
        />,
      ),
    );

    const link = screen.getByRole('link', { name: 'Dokumentation' });
    expect(link).toHaveAttribute('href', '/docs');
    expect(link).not.toHaveAttribute('target');
    expect(screen.getByTestId('item-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();
  });

  it('opens an external link in a new tab with a launch icon', async () => {
    await renderInTestApp(
      inOpenSidebar(
        <SidebarConfiguredItem
          icon={Icon}
          text="Docs"
          item={item({ to: 'https://example.com/docs', target: '_blank' })}
        />,
      ),
    );

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', 'https://example.com/docs');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByTestId('LaunchIcon')).toBeInTheDocument();
  });

  it('does not show the launch icon for an internal link opened in a new tab', async () => {
    await renderInTestApp(
      inOpenSidebar(
        <SidebarConfiguredItem
          icon={Icon}
          text="Docs"
          item={item({ to: '/docs', target: '_blank' })}
        />,
      ),
    );

    expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute(
      'target',
      '_blank',
    );
    expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();
  });

  it('forwards an explicit _self target', async () => {
    await renderInTestApp(
      inOpenSidebar(
        <SidebarConfiguredItem
          icon={Icon}
          text="Docs"
          item={item({ to: 'https://example.com/docs', target: '_self' })}
        />,
      ),
    );

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('target', '_self');
    expect(link).not.toHaveAttribute('rel');
    expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();
  });

  it('renders a button that calls onClick when there is no link', async () => {
    const onClick = jest.fn();
    await renderInTestApp(
      inOpenSidebar(
        <SidebarConfiguredItem
          icon={Icon}
          text="Help"
          item={item({ onClick })}
        />,
      ),
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Help' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('SidebarConfiguredSubmenuItem', () => {
  const inSubmenu = (children: ReactNode) => (
    <SidebarSubmenu title="Group">{children}</SidebarSubmenu>
  );

  it('renders the standard submenu item without a configured target', async () => {
    await renderInTestApp(
      inSubmenu(
        <SidebarConfiguredSubmenuItem
          icon={Icon}
          title="RBAC"
          item={item({ to: '/rbac' })}
        />,
      ),
    );

    const link = screen.getByRole('link', { name: 'RBAC' });
    expect(link).toHaveAttribute('href', '/rbac');
    expect(link).not.toHaveAttribute('target');
  });

  it('renders the title as an external link with a launch icon', async () => {
    await renderInTestApp(
      inSubmenu(
        <SidebarConfiguredSubmenuItem
          icon={Icon}
          title="Status"
          item={item({ to: 'https://status.example.com', target: '_blank' })}
        />,
      ),
    );

    const link = screen.getByRole('link', { name: /^Status/ });
    expect(link).toHaveTextContent('Status');
    expect(link).toHaveAttribute('href', 'https://status.example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    // Only our own launch icon, not the one `Link` adds for external links.
    expect(screen.getAllByTestId('LaunchIcon')).toHaveLength(1);
  });

  it('forwards a _self target without a launch icon', async () => {
    await renderInTestApp(
      inSubmenu(
        <SidebarConfiguredSubmenuItem
          icon={Icon}
          title="Status"
          item={item({ to: '/status', target: '_self' })}
        />,
      ),
    );

    const link = screen.getByRole('link', { name: 'Status' });
    expect(link).toHaveAttribute('target', '_self');
    expect(link).not.toHaveAttribute('rel');
    expect(screen.queryByTestId('LaunchIcon')).not.toBeInTheDocument();
  });
});
