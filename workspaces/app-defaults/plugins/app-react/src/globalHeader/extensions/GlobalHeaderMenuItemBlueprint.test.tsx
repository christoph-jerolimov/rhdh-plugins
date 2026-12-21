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

import { createExtensionTester } from '@backstage/frontend-test-utils';

import { GlobalHeaderMenuItemBlueprint } from './GlobalHeaderMenuItemBlueprint';
import { globalHeaderMenuItemDataRef } from './dataRefs';

jest.mock('./resolveExtensionComponent', () => ({
  resolveLazyComponent: jest.fn(() => {
    const Lazy = () => null;
    return Lazy;
  }),
  resolveSyncComponent: jest.fn(() => {
    const Sync = () => null;
    return Sync;
  }),
}));

const { resolveLazyComponent, resolveSyncComponent } = jest.requireMock(
  './resolveExtensionComponent',
) as { resolveLazyComponent: jest.Mock; resolveSyncComponent: jest.Mock };

const Custom = () => null;

describe('GlobalHeaderMenuItemBlueprint', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('attaches to the menuItems input of the global header', () => {
    const extension = GlobalHeaderMenuItemBlueprint.make({
      name: 'docs',
      params: { target: 'help', title: 'Docs', link: '/docs' },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('gh-menu-item');
    expect(spec.name).toBe('docs');
    expect(spec.attachTo).toEqual({
      id: 'app-root-wrapper:app/global-header',
      input: 'menuItems',
    });
  });

  it('yields a data item with titles, sub titles and section fields from params', () => {
    const onClick = jest.fn();
    const tester = createExtensionTester(
      GlobalHeaderMenuItemBlueprint.make({
        name: 'docs',
        params: {
          target: 'help',
          title: 'Docs',
          titleKey: 'help.docs',
          subTitle: 'Read the docs',
          subTitleKey: 'help.docsSubTitle',
          icon: 'docs',
          link: '/docs',
          onClick,
          priority: 10,
          sectionLabel: 'Documentation',
          sectionLink: '/all-docs',
          sectionLinkLabel: 'All docs',
        },
      }),
    );

    expect(tester.get(globalHeaderMenuItemDataRef)).toEqual({
      target: 'help',
      component: undefined,
      type: 'data',
      title: 'Docs',
      titleKey: 'help.docs',
      subTitle: 'Read the docs',
      subTitleKey: 'help.docsSubTitle',
      icon: 'docs',
      link: '/docs',
      onClick,
      priority: 10,
      sectionLabel: 'Documentation',
      sectionLink: '/all-docs',
      sectionLinkLabel: 'All docs',
    });
  });

  it('lets app-config override the data fields', () => {
    const tester = createExtensionTester(
      GlobalHeaderMenuItemBlueprint.make({
        name: 'docs',
        params: {
          target: 'help',
          title: 'Docs',
          subTitle: 'Read the docs',
          icon: 'docs',
          link: '/docs',
          priority: 10,
          sectionLabel: 'Documentation',
          sectionLink: '/all-docs',
          sectionLinkLabel: 'All docs',
        },
      }),
      {
        config: {
          title: 'Guides',
          icon: 'book',
          link: '/guides',
          priority: 99,
          sectionLabel: 'Learning',
          sectionLink: '/learning',
          sectionLinkLabel: 'Learn more',
        },
      },
    );

    expect(tester.get(globalHeaderMenuItemDataRef)).toMatchObject({
      target: 'help',
      type: 'data',
      title: 'Guides',
      subTitle: 'Read the docs',
      icon: 'book',
      link: '/guides',
      priority: 99,
      sectionLabel: 'Learning',
      sectionLink: '/learning',
      sectionLinkLabel: 'Learn more',
    });
  });

  describe('title and titleKey precedence', () => {
    const make = () =>
      GlobalHeaderMenuItemBlueprint.make({
        name: 'docs',
        params: { target: 'help', title: 'Docs', titleKey: 'help.docs' },
      });

    it('clears the params titleKey when config sets a title', () => {
      const data = createExtensionTester(make(), {
        config: { title: 'Custom Title' },
      }).get(globalHeaderMenuItemDataRef);

      expect(data.title).toBe('Custom Title');
      expect(data.titleKey).toBeUndefined();
    });

    it('keeps the params title when config only sets a titleKey', () => {
      const data = createExtensionTester(make(), {
        config: { titleKey: 'custom.key' },
      }).get(globalHeaderMenuItemDataRef);

      expect(data.title).toBe('Docs');
      expect(data.titleKey).toBe('custom.key');
    });

    it('uses both title and titleKey from config when both are set', () => {
      const data = createExtensionTester(make(), {
        config: { title: 'Custom Title', titleKey: 'custom.key' },
      }).get(globalHeaderMenuItemDataRef);

      expect(data.title).toBe('Custom Title');
      expect(data.titleKey).toBe('custom.key');
    });

    it('does not let config change the sub title', () => {
      const data = createExtensionTester(
        GlobalHeaderMenuItemBlueprint.make({
          name: 'docs',
          params: {
            target: 'help',
            title: 'Docs',
            subTitle: 'Read the docs',
            subTitleKey: 'help.docsSubTitle',
          },
        }),
        { config: { title: 'Custom Title' } },
      ).get(globalHeaderMenuItemDataRef);

      expect(data.subTitle).toBe('Read the docs');
      expect(data.subTitleKey).toBe('help.docsSubTitle');
    });
  });

  describe('item type', () => {
    it('is "component" for a custom component without data fields', () => {
      const data = createExtensionTester(
        GlobalHeaderMenuItemBlueprint.make({
          name: 'logout',
          params: { target: 'profile', component: Custom },
        }),
      ).get(globalHeaderMenuItemDataRef);

      expect(data.type).toBe('component');
      expect(data.component).toEqual(expect.any(Function));
      expect(resolveSyncComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          spec: expect.objectContaining({ id: 'gh-menu-item:logout' }),
        }),
        Custom,
      );
    });

    it('prefers the loader over the sync component', () => {
      const loader = async () => Custom;
      const data = createExtensionTester(
        GlobalHeaderMenuItemBlueprint.make({
          name: 'logout',
          params: { target: 'profile', loader, component: Custom },
        }),
      ).get(globalHeaderMenuItemDataRef);

      expect(data.type).toBe('component');
      expect(resolveLazyComponent).toHaveBeenCalledWith(
        expect.objectContaining({
          spec: expect.objectContaining({ id: 'gh-menu-item:logout' }),
        }),
        loader,
      );
      expect(resolveSyncComponent).not.toHaveBeenCalled();
    });

    it.each([
      ['title', { title: 'Profile' }],
      ['titleKey', { titleKey: 'profile.title' }],
      ['link', { link: '/profile' }],
    ])(
      'is "data" for a custom component that also has a %s',
      (_field, fields) => {
        const data = createExtensionTester(
          GlobalHeaderMenuItemBlueprint.make({
            name: 'profile',
            params: { target: 'profile', component: Custom, ...fields },
          }),
        ).get(globalHeaderMenuItemDataRef);

        expect(data.type).toBe('data');
        expect(data.component).toEqual(expect.any(Function));
        expect(data).toMatchObject(fields);
      },
    );

    it('becomes "data" when config adds a title to a custom component', () => {
      const data = createExtensionTester(
        GlobalHeaderMenuItemBlueprint.make({
          name: 'profile',
          params: { target: 'profile', component: Custom },
        }),
        { config: { title: 'Profile' } },
      ).get(globalHeaderMenuItemDataRef);

      expect(data.type).toBe('data');
      expect(data.title).toBe('Profile');
    });

    it('is "data" without a component when nothing but the target is given', () => {
      const data = createExtensionTester(
        GlobalHeaderMenuItemBlueprint.make({
          name: 'empty',
          params: { target: 'help' },
        }),
      ).get(globalHeaderMenuItemDataRef);

      expect(data.type).toBe('data');
      expect(data.component).toBeUndefined();
      expect(data.title).toBeUndefined();
      expect(data.titleKey).toBeUndefined();
    });
  });
});
