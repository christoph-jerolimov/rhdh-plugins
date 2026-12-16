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

import { TemplateCardBadgeBlueprint } from './TemplateCardBadgeBlueprint';
import { templateCardBadgeDataRef } from './templateCardBadgeDataRef';

const Badge = () => null;

describe('TemplateCardBadgeBlueprint', () => {
  it('attaches to the badges input of the template card', () => {
    const extension = TemplateCardBadgeBlueprint.make({
      name: 'time-saved',
      params: { component: Badge },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('template-card-badge');
    expect(spec.name).toBe('time-saved');
    expect(spec.attachTo).toEqual({
      id: 'component:app/scaffolder-template-card',
      input: 'badges',
    });
  });

  it('exposes the badge data ref', () => {
    expect(TemplateCardBadgeBlueprint.dataRefs.badge).toBe(
      templateCardBadgeDataRef,
    );
  });

  it('yields the badge component and priority', () => {
    const tester = createExtensionTester(
      TemplateCardBadgeBlueprint.make({
        name: 'time-saved',
        params: { component: Badge, priority: 20 },
      }),
    );

    expect(tester.get(templateCardBadgeDataRef)).toEqual({
      component: Badge,
      priority: 20,
    });
  });

  it('leaves the priority undefined when it is not provided', () => {
    const tester = createExtensionTester(
      TemplateCardBadgeBlueprint.make({
        name: 'time-saved',
        params: { component: Badge },
      }),
    );

    const data = tester.get(templateCardBadgeDataRef);
    expect(data.component).toBe(Badge);
    expect(data.priority).toBeUndefined();
  });
});
