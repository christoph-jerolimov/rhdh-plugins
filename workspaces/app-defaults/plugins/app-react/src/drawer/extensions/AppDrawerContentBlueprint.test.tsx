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

import { AppDrawerContentBlueprint } from './AppDrawerContentBlueprint';
import { appDrawerContentDataRef } from './appDrawerContentDataRef';

const element = <div>Drawer body</div>;

describe('AppDrawerContentBlueprint', () => {
  it('attaches to the drawers input of the app drawer', () => {
    const extension = AppDrawerContentBlueprint.make({
      name: 'my-drawer',
      params: { id: 'my-drawer', element },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('app-drawer-content');
    expect(spec.name).toBe('my-drawer');
    expect(spec.attachTo).toEqual({
      id: 'app-root-wrapper:app/drawer',
      input: 'drawers',
    });
  });

  it('exposes the content data ref', () => {
    expect(AppDrawerContentBlueprint.dataRefs.content).toBe(
      appDrawerContentDataRef,
    );
  });

  it('yields the drawer content from params', () => {
    const tester = createExtensionTester(
      AppDrawerContentBlueprint.make({
        name: 'my-drawer',
        params: {
          id: 'my-drawer',
          element,
          resizable: true,
          defaultWidth: 500,
          priority: 10,
        },
      }),
    );

    expect(tester.get(appDrawerContentDataRef)).toEqual({
      id: 'my-drawer',
      element,
      resizable: true,
      defaultWidth: 500,
      priority: 10,
    });
  });

  it('leaves optional fields undefined when only id and element are given', () => {
    const tester = createExtensionTester(
      AppDrawerContentBlueprint.make({
        name: 'my-drawer',
        params: { id: 'my-drawer', element },
      }),
    );

    const data = tester.get(appDrawerContentDataRef);
    expect(data.id).toBe('my-drawer');
    expect(data.element).toBe(element);
    expect(data.resizable).toBeUndefined();
    expect(data.defaultWidth).toBeUndefined();
    expect(data.priority).toBeUndefined();
  });

  it('lets app-config override resizable, defaultWidth and priority', () => {
    const tester = createExtensionTester(
      AppDrawerContentBlueprint.make({
        name: 'my-drawer',
        params: {
          id: 'my-drawer',
          element,
          resizable: true,
          defaultWidth: 500,
          priority: 10,
        },
      }),
      { config: { resizable: false, defaultWidth: 600, priority: 99 } },
    );

    expect(tester.get(appDrawerContentDataRef)).toMatchObject({
      id: 'my-drawer',
      resizable: false,
      defaultWidth: 600,
      priority: 99,
    });
  });

  it('keeps the id and element from params when config is applied', () => {
    const tester = createExtensionTester(
      AppDrawerContentBlueprint.make({
        name: 'my-drawer',
        params: { id: 'my-drawer', element, defaultWidth: 500 },
      }),
      { config: { priority: 5 } },
    );

    expect(tester.get(appDrawerContentDataRef)).toEqual({
      id: 'my-drawer',
      element,
      resizable: undefined,
      defaultWidth: 500,
      priority: 5,
    });
  });
});
