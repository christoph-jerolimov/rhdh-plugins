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
import { createRouteRef } from '@backstage/frontend-plugin-api';

/** Route of the standalone `page:routing-demo/standalone` page. */
export const standalonePageRouteRef = createRouteRef();

/** Routes of the three sub-pages (tabs) of the `page:routing-demo` page. */
export const subPageOneRouteRef = createRouteRef();
export const subPageTwoRouteRef = createRouteRef();
export const subPageThreeRouteRef = createRouteRef();

/**
 * Entity the links to the catalog content tab point at. Any entity works, this
 * one ships with the local example catalog (examples/entities.yaml).
 */
export const DEMO_ENTITY = {
  namespace: 'default',
  kind: 'component',
  name: 'example-website',
};

/** Path of the entity content tab, relative to the entity page. */
export const ENTITY_CONTENT_PATH = 'routing-demo';
