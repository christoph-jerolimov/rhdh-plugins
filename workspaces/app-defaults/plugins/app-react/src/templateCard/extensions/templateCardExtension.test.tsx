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

import type { ExtensionDefinition } from '@backstage/frontend-plugin-api';
import { createExtensionTester } from '@backstage/frontend-test-utils';
import { SwappableComponentBlueprint } from '@backstage/plugin-app-react';
import { TemplateCard as TemplateCardRef } from '@backstage/plugin-scaffolder-react/alpha';
import { render, screen } from '@testing-library/react';

import { TemplateCardActionBlueprint } from './TemplateCardActionBlueprint';
import { TemplateCardBadgeBlueprint } from './TemplateCardBadgeBlueprint';
import {
  templateCardExtension,
  templateCardModule,
} from './templateCardExtension';

const mockTemplateCard = jest.fn((props: any) => (
  <div data-testid="mock-template-card">{props.template?.metadata?.title}</div>
));

jest.mock('../components/TemplateCard', () => ({
  TemplateCard: (props: any) => mockTemplateCard(props),
}));

const template = {
  apiVersion: 'scaffolder.backstage.io/v1beta3',
  kind: 'Template',
  metadata: { name: 'my-template', title: 'My Template' },
  spec: { type: 'service', steps: [] },
};

// The extension tester mounts the subject without the `app` plugin namespace,
// so contributions are re-attached to the id the subject has in the tester.
const attachTo = (input: 'action' | 'badges') => ({
  id: 'component:scaffolder-template-card',
  input,
});

const loadCard = async (...contributions: ExtensionDefinition<any>[]) => {
  const tester = createExtensionTester(templateCardExtension);
  contributions.forEach(contribution => tester.add(contribution));
  const data = tester.get(SwappableComponentBlueprint.dataRefs.component);
  const Card = (await data.loader!()) as (props: any) => JSX.Element | null;
  return { data, Card };
};

describe('templateCardExtension', () => {
  beforeEach(() => {
    mockTemplateCard.mockClear();
  });

  it('attaches to the swappable components api as the scaffolder template card', () => {
    const spec = JSON.parse(JSON.stringify(templateCardExtension));

    expect(spec.kind).toBe('component');
    expect(spec.name).toBe('scaffolder-template-card');
    expect(spec.attachTo).toEqual({
      id: 'api:app/swappable-components',
      input: 'components',
    });
  });

  it('swaps the upstream scaffolder TemplateCard', () => {
    const data = createExtensionTester(templateCardExtension).get(
      SwappableComponentBlueprint.dataRefs.component,
    );

    expect(data.ref).toBe(TemplateCardRef.ref);
  });

  it('renders the card without action override or badges by default', async () => {
    const { Card } = await loadCard();
    const onSelected = jest.fn();

    render(<Card template={template} onSelected={onSelected} />);

    expect(screen.getByTestId('mock-template-card')).toHaveTextContent(
      'My Template',
    );
    expect(mockTemplateCard).toHaveBeenCalledWith({
      template,
      onSelected,
      actionOverride: undefined,
      badges: [],
    });
  });

  it('passes contributed badges to the card', async () => {
    const BadgeA = () => null;
    const BadgeB = () => null;
    const { Card } = await loadCard(
      TemplateCardBadgeBlueprint.make({
        name: 'a',
        attachTo: attachTo('badges'),
        params: { component: BadgeA, priority: 20 },
      }),
      TemplateCardBadgeBlueprint.make({
        name: 'b',
        attachTo: attachTo('badges'),
        params: { component: BadgeB },
      }),
    );

    render(<Card template={template} />);

    const { badges, actionOverride } = mockTemplateCard.mock.calls[0][0];
    expect(actionOverride).toBeUndefined();
    expect(badges).toHaveLength(2);
    expect(badges).toEqual(
      expect.arrayContaining([
        { component: BadgeA, priority: 20 },
        { component: BadgeB, priority: undefined },
      ]),
    );
  });

  it('passes the contributed action component as the action override', async () => {
    const Action = () => null;
    const { Card } = await loadCard(
      TemplateCardActionBlueprint.make({
        name: 'custom',
        attachTo: attachTo('action'),
        params: { component: Action },
      }),
    );

    render(<Card template={template} />);

    expect(mockTemplateCard.mock.calls[0][0].actionOverride).toBe(Action);
  });

  it('uses only one action when several are contributed', async () => {
    const First = () => null;
    const Second = () => null;
    const { Card } = await loadCard(
      TemplateCardActionBlueprint.make({
        name: 'first',
        attachTo: attachTo('action'),
        params: { component: First },
      }),
      TemplateCardActionBlueprint.make({
        name: 'second',
        attachTo: attachTo('action'),
        params: { component: Second },
      }),
    );

    render(<Card template={template} />);

    expect([First, Second]).toContain(
      mockTemplateCard.mock.calls[0][0].actionOverride,
    );
  });
});

describe('templateCardModule', () => {
  it('is an app module', () => {
    expect(templateCardModule.pluginId).toBe('app');
    expect(templateCardModule.$$type).toBe('@backstage/FrontendModule');
  });
});
