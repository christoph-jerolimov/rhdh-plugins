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
import { renderInTestApp } from '@backstage/test-utils';

import { MenuSection, type MenuItemConfig } from './MenuSection';

jest.mock('../../hooks/useTranslation', () => {
  const { mockUseTranslation } = require('../../test-utils/mockTranslations');
  return { useTranslation: mockUseTranslation };
});

const receivedProps = jest.fn();

/** Minimal item component that exposes the props MenuSection passes on. */
const TestItem = (props: any) => {
  receivedProps(props);
  return <span>{props.title}</span>;
};

const linkItem = (overrides: Partial<MenuItemConfig> = {}): MenuItemConfig => ({
  Component: TestItem,
  label: 'Documentation',
  link: '/docs',
  ...overrides,
});

describe('MenuSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // MenuSection renders MenuItem with `component={Fragment}` for headers and
    // items without link, which makes React complain about the props MUI
    // passes to the Fragment. Silence only that known noise.
    // eslint-disable-next-line no-console
    const originalError = console.error;
    jest.spyOn(console, 'error').mockImplementation((...args) => {
      if (typeof args[0] === 'string' && args[0].includes('React.Fragment')) {
        return;
      }
      originalError(...args);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the section label as plain text when it is not a translation key', async () => {
    await renderInTestApp(
      <MenuSection
        sectionLabel="My section"
        items={[linkItem()]}
        handleClose={jest.fn()}
      />,
    );

    expect(screen.getByText('My section')).toBeInTheDocument();
  });

  it('translates a section label that looks like a translation key', async () => {
    await renderInTestApp(
      <MenuSection
        sectionLabel="applicationLauncher.sections.documentation"
        items={[linkItem({ label: 'Item' })]}
        handleClose={jest.fn()}
      />,
    );

    expect(screen.getByText('Documentation')).toBeInTheDocument();
    expect(
      screen.queryByText('applicationLauncher.sections.documentation'),
    ).not.toBeInTheDocument();
  });

  it('renders no section header when there is no section label', async () => {
    await renderInTestApp(
      <MenuSection
        optionalLink="/all"
        optionalLinkLabel="All items"
        items={[linkItem()]}
        handleClose={jest.fn()}
      />,
    );

    expect(screen.queryByText('All items')).not.toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
  });

  it('renders the section header as link when an optional link is configured', async () => {
    const user = userEvent.setup();
    const handleClose = jest.fn();
    await renderInTestApp(
      <MenuSection
        sectionLabel="My section"
        optionalLink="/all"
        optionalLinkLabel="All items"
        items={[linkItem()]}
        handleClose={handleClose}
      />,
    );

    const header = screen.getByRole('menuitem', {
      name: 'My section All items',
    });
    expect(header).toHaveAttribute('href', '/all');

    await user.click(header);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('renders each item as link and passes label, icon and link to its component', async () => {
    await renderInTestApp(
      <MenuSection
        items={[
          linkItem({
            label: 'Documentation',
            labelKey: 'applicationLauncher.sections.documentation',
            subLabel: 'Read the docs',
            subLabelKey: 'some.sub.key',
            icon: 'article',
          }),
          linkItem({ label: 'Support', link: 'https://example.com/support' }),
        ]}
        handleClose={jest.fn()}
      />,
    );

    expect(
      screen.getByRole('menuitem', { name: 'Documentation' }),
    ).toHaveAttribute('href', '/docs');
    expect(screen.getByRole('menuitem', { name: /Support/ })).toHaveAttribute(
      'href',
      'https://example.com/support',
    );
    expect(receivedProps).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Documentation',
        titleKey: 'applicationLauncher.sections.documentation',
        subTitle: 'Read the docs',
        subTitleKey: 'some.sub.key',
        icon: 'article',
        to: '/docs',
      }),
    );
  });

  it('calls the item onClick and handleClose when a link item is clicked', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    const handleClose = jest.fn();
    await renderInTestApp(
      <MenuSection items={[linkItem({ onClick })]} handleClose={handleClose} />,
    );

    await user.click(screen.getByRole('menuitem', { name: 'Documentation' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('renders an item without link unwrapped and leaves closing to its component', async () => {
    const user = userEvent.setup();
    const handleClose = jest.fn();
    const ActionItem = (props: any) => (
      <button onClick={props.onClick}>{props.title}</button>
    );

    await renderInTestApp(
      <MenuSection
        items={[
          { Component: ActionItem, label: 'Run action', link: undefined },
        ]}
        handleClose={handleClose}
      />,
    );

    // No wrapping menu item / link, so nested full menu items are not doubled.
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Run action' }));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('passes handleClose as onClick to the item component', async () => {
    const handleClose = jest.fn();
    await renderInTestApp(
      <MenuSection items={[linkItem()]} handleClose={handleClose} />,
    );

    expect(receivedProps).toHaveBeenCalledWith(
      expect.objectContaining({ onClick: handleClose }),
    );
  });

  it('renders a divider unless hideDivider is set', async () => {
    const { unmount } = await renderInTestApp(
      <MenuSection items={[linkItem()]} handleClose={jest.fn()} />,
    );
    expect(screen.getByRole('separator')).toBeInTheDocument();
    unmount();

    await renderInTestApp(
      <MenuSection items={[linkItem()]} hideDivider handleClose={jest.fn()} />,
    );
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });
});
