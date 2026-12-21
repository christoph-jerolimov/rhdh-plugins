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

import { ErrorReport } from './ErrorReport';

describe('ErrorReport', () => {
  it('renders the title in an error panel', async () => {
    await renderInTestApp(
      <ErrorReport title="Could not fetch data." errorText="Network error" />,
    );

    expect(screen.getByText(/Could not fetch data\./)).toBeInTheDocument();
  });

  it('renders the error text as a code snippet', async () => {
    await renderInTestApp(
      <ErrorReport
        title="Could not fetch data."
        errorText="Error: 503 Service Unavailable"
      />,
    );

    expect(
      screen.getByText(/503 Service Unavailable/, { selector: 'pre *' }),
    ).toBeInTheDocument();
  });

  it('keeps the title and the error text apart', async () => {
    await renderInTestApp(
      <ErrorReport title="Something failed" errorText="Unknown error" />,
    );

    expect(screen.getByText(/Something failed/)).not.toHaveTextContent(
      'Unknown error',
    );
    expect(screen.getByText(/Unknown error/)).toBeInTheDocument();
  });
});
