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

import { render } from '@testing-library/react';

import RedHatDeveloperHubLogo from './RedHatDeveloperHubLogo';

describe('RedHatDeveloperHubLogo', () => {
  it('renders the logo as svg with a fixed size', () => {
    const { container } = render(<RedHatDeveloperHubLogo textFill="#fff" />);

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('width', '150');
    expect(svg).toHaveAttribute('height', '40');
    expect(svg).toHaveAttribute('viewBox', '0 0 931.8 244');
  });

  it('applies textFill to the text group but keeps the red hat color', () => {
    const { container, rerender } = render(
      <RedHatDeveloperHubLogo textFill="#123456" />,
    );

    expect(container.querySelector('g[fill="#123456"]')).toBeInTheDocument();
    expect(container.querySelector('path[fill="#e00"]')).toBeInTheDocument();

    rerender(<RedHatDeveloperHubLogo textFill="#abcdef" />);

    expect(
      container.querySelector('g[fill="#123456"]'),
    ).not.toBeInTheDocument();
    expect(container.querySelector('g[fill="#abcdef"]')).toBeInTheDocument();
    expect(container.querySelector('path[fill="#e00"]')).toBeInTheDocument();
  });
});
