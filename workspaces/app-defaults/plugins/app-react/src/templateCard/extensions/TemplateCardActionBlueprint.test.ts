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

import { TemplateCardActionBlueprint } from './TemplateCardActionBlueprint';
import { templateCardActionDataRef } from './templateCardActionDataRef';

const Action = () => null;

describe('TemplateCardActionBlueprint', () => {
  it('attaches to the action input of the template card', () => {
    const extension = TemplateCardActionBlueprint.make({
      name: 'custom-action',
      params: { component: Action },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('template-card-action');
    expect(spec.name).toBe('custom-action');
    expect(spec.attachTo).toEqual({
      id: 'component:app/scaffolder-template-card',
      input: 'action',
    });
  });

  it('exposes the action data ref', () => {
    expect(TemplateCardActionBlueprint.dataRefs.action).toBe(
      templateCardActionDataRef,
    );
  });

  it('yields the action component', () => {
    const tester = createExtensionTester(
      TemplateCardActionBlueprint.make({
        name: 'custom-action',
        params: { component: Action },
      }),
    );

    expect(tester.get(templateCardActionDataRef)).toEqual({
      component: Action,
    });
  });
});
