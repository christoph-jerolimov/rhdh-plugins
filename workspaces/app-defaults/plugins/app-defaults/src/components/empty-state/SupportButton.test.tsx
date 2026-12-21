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

import { SupportButton } from './SupportButton';

const DEFAULT_SUPPORT_URL =
  'https://access.redhat.com/documentation/red_hat_developer_hub';

describe('SupportButton', () => {
  it('links to the Red Hat documentation when nothing is configured', async () => {
    await renderInTestApp(<SupportButton />);

    expect(screen.getByRole('link', { name: 'Support' })).toHaveAttribute(
      'href',
      DEFAULT_SUPPORT_URL,
    );
  });

  it('uses app.support.url from the app config', async () => {
    await renderInTestApp(<SupportButton />, {
      config: { app: { support: { url: 'https://support.example.com' } } },
    });

    expect(screen.getByRole('link', { name: 'Support' })).toHaveAttribute(
      'href',
      'https://support.example.com',
    );
  });

  it('prefers the supportUrl prop over the app config', async () => {
    await renderInTestApp(
      <SupportButton supportUrl="https://prop.example.com/help" />,
      {
        config: { app: { support: { url: 'https://support.example.com' } } },
      },
    );

    expect(screen.getByRole('link', { name: 'Support' })).toHaveAttribute(
      'href',
      'https://prop.example.com/help',
    );
  });

  it('opens the support page in a new tab without leaking the opener', async () => {
    await renderInTestApp(<SupportButton />);

    const link = screen.getByRole('link', { name: 'Support' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
