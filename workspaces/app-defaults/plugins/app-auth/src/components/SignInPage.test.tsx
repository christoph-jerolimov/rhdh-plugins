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

import {
  atlassianAuthApiRef,
  bitbucketAuthApiRef,
  bitbucketServerAuthApiRef,
  configApiRef,
  discoveryApiRef,
  githubAuthApiRef,
  gitlabAuthApiRef,
  googleAuthApiRef,
  microsoftAuthApiRef,
  oktaAuthApiRef,
  oneloginAuthApiRef,
  type SignInPageProps,
} from '@backstage/core-plugin-api';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen } from '@testing-library/react';

import {
  auth0AuthApiRef,
  keycloakAuthApiRef,
  oidcAuthApiRef,
  pingfederateAuthApiRef,
  samlAuthApiRef,
} from '../AuthApiRefs';
import { SignInPage } from './SignInPage';

const mockProxiedSignInPage = jest.fn((props: { provider: string }) => (
  <div data-testid="proxied-sign-in-page">{props.provider}</div>
));

jest.mock('@backstage/core-components', () => ({
  ...jest.requireActual('@backstage/core-components'),
  ProxiedSignInPage: (props: { provider: string }) =>
    mockProxiedSignInPage(props),
}));

type ConfigData = NonNullable<Parameters<typeof mockApis.config>[0]>['data'];

const onSignInSuccess = jest.fn();

// The provider cards resolve their auth API on render but only call it once
// the user clicks sign in, so empty stubs are enough here.
const authApiRefs = [
  atlassianAuthApiRef,
  auth0AuthApiRef,
  bitbucketAuthApiRef,
  bitbucketServerAuthApiRef,
  githubAuthApiRef,
  gitlabAuthApiRef,
  googleAuthApiRef,
  keycloakAuthApiRef,
  microsoftAuthApiRef,
  oidcAuthApiRef,
  oktaAuthApiRef,
  oneloginAuthApiRef,
  pingfederateAuthApiRef,
  samlAuthApiRef,
];

const renderSignInPage = (
  data: ConfigData,
  props: Partial<SignInPageProps> = {},
) =>
  renderInTestApp(
    <TestApiProvider
      apis={[
        [
          configApiRef,
          // The upstream sign-in page requires `app.title` for its header.
          mockApis.config({ data: { app: { title: 'Test App' }, ...data } }),
        ],
        // Resolved by the guest provider card.
        [discoveryApiRef, mockApis.discovery()],
        ...authApiRefs.map(ref => [ref, {}] as const),
      ]}
    >
      <SignInPage onSignInSuccess={onSignInSuccess} {...props} />
    </TestApiProvider>,
  );

/** The sign-in messages of the offered provider cards, in display order. */
const providerMessages = () =>
  screen.getAllByText(/^Sign in using /).map(message => message.textContent);

describe('SignInPage', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('missing configuration', () => {
    it.each([
      ['is not set', { auth: { providers: { github: {} } } }],
      ['is blank', { auth: { environment: '  ', providers: { github: {} } } }],
    ])('shows an error panel when auth.environment %s', async (_case, data) => {
      await renderSignInPage(data);

      expect(screen.getByText(/Sign-in is not available/)).toBeInTheDocument();
      expect(
        screen.getByText(
          'Missing required app configuration: auth.environment must be set',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText(/in your app configuration/)).toHaveTextContent(
        'Set auth.environment in your app configuration (for example development for local use or production in deployed environments).',
      );
      expect(screen.getByText('auth.environment').tagName).toBe('CODE');
      expect(
        screen.queryByText('Select a sign-in method'),
      ).not.toBeInTheDocument();
    });

    it('shows an error panel when no providers are configured', async () => {
      await renderSignInPage({ auth: { environment: 'development' } });

      expect(screen.getByText(/Sign-in is not available/)).toBeInTheDocument();
      expect(
        screen.getByText('No authentication providers are configured'),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/To enable sign-in, configure/),
      ).toHaveTextContent(
        'To enable sign-in, configure at least one authentication provider in your app configuration under auth.providers.',
      );
      expect(screen.getByText('auth.providers').tagName).toBe('CODE');
    });

    it('shows the no providers error when only unknown providers are configured', async () => {
      await renderSignInPage({
        auth: { environment: 'development', providers: { unknown: {} } },
      });

      expect(
        screen.getByText('No authentication providers are configured'),
      ).toBeInTheDocument();
    });

    it('shows the no providers error when signInPage is an empty list', async () => {
      await renderSignInPage({
        auth: { environment: 'development', providers: { github: {} } },
        signInPage: [],
      });

      expect(
        screen.getByText('No authentication providers are configured'),
      ).toBeInTheDocument();
    });
  });

  describe('provider selection', () => {
    it('offers the providers from the auth.providers keys with translated titles and messages', async () => {
      await renderSignInPage({
        auth: {
          environment: 'development',
          providers: { github: {}, oidc: {}, bitbucketServer: {} },
        },
      });

      expect(
        await screen.findByText('Select a sign-in method'),
      ).toBeInTheDocument();
      expect(providerMessages()).toEqual([
        'Sign in using GitHub',
        'Sign in using OIDC',
        'Sign in using Bitbucket Server',
      ]);
      expect(screen.getByText('GitHub')).toBeInTheDocument();
      expect(screen.getByText('OIDC')).toBeInTheDocument();
      expect(screen.getByText('Bitbucket Server')).toBeInTheDocument();
      expect(mockProxiedSignInPage).not.toHaveBeenCalled();
    });

    it('ignores unknown providers', async () => {
      await renderSignInPage({
        auth: {
          environment: 'development',
          providers: { unknown: {}, keycloak: {} },
        },
      });

      expect(
        await screen.findByText('Select a sign-in method'),
      ).toBeInTheDocument();
      expect(providerMessages()).toEqual(['Sign in using Keycloak']);
      expect(screen.getByText('Keycloak')).toBeInTheDocument();
    });

    it('lets signInPage override which providers are offered and their order', async () => {
      await renderSignInPage({
        auth: {
          environment: 'development',
          providers: { github: {}, gitlab: {}, google: {} },
        },
        signInPage: ['saml', 'github'],
      });

      expect(
        await screen.findByText('Select a sign-in method'),
      ).toBeInTheDocument();
      expect(providerMessages()).toEqual([
        'Sign in using SAML',
        'Sign in using GitHub',
      ]);
      expect(screen.queryByText('GitLab')).not.toBeInTheDocument();
      expect(screen.queryByText('Google')).not.toBeInTheDocument();
    });

    it('accepts a single provider name as signInPage', async () => {
      await renderSignInPage({
        auth: { environment: 'development', providers: { github: {} } },
        signInPage: 'pingfederate',
      });

      expect(
        await screen.findByText('Select a sign-in method'),
      ).toBeInTheDocument();
      expect(providerMessages()).toEqual(['Sign in using PingFederate']);
      expect(screen.getByText('PingFederate')).toBeInTheDocument();
    });

    it('offers guest sign-in alongside other providers', async () => {
      await renderSignInPage({
        auth: {
          environment: 'development',
          providers: { guest: {}, github: {} },
        },
      });

      expect(
        await screen.findByText('Select a sign-in method'),
      ).toBeInTheDocument();
      expect(screen.getByText('Guest')).toBeInTheDocument();
      expect(screen.getByText('GitHub')).toBeInTheDocument();
      expect(mockProxiedSignInPage).not.toHaveBeenCalled();
    });
  });

  describe('proxied providers', () => {
    it.each(['azure-easyauth', 'cfaccess', 'gcp-iap', 'oauth2Proxy'])(
      'delegates to the proxied sign-in page for %s',
      async provider => {
        await renderSignInPage({
          auth: { environment: 'production' },
          signInPage: provider,
        });

        expect(screen.getByTestId('proxied-sign-in-page')).toHaveTextContent(
          provider,
        );
        expect(mockProxiedSignInPage).toHaveBeenCalledWith({
          onSignInSuccess,
          provider,
        });
        expect(
          screen.queryByText('Select a sign-in method'),
        ).not.toBeInTheDocument();
      },
    );

    it('prefers a proxied provider over the other configured providers', async () => {
      await renderSignInPage({
        auth: {
          environment: 'production',
          providers: { github: {}, oauth2Proxy: {} },
        },
      });

      expect(screen.getByTestId('proxied-sign-in-page')).toHaveTextContent(
        'oauth2Proxy',
      );
      expect(screen.queryByText('GitHub')).not.toBeInTheDocument();
    });
  });
});
