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

/** Path of the entity content tab, relative to the catalog entity page. */
export const ENTITY_CONTENT_PATH = '/navigation-test';

/** The entity whose content tab the links on the other pages point to. */
export const TARGET_ENTITY = {
  namespace: 'default',
  kind: 'component',
  name: 'example-website',
};

export const PAGE_IDS = [
  'entity-content',
  'page',
  'sub-page-1',
  'sub-page-2',
  'sub-page-3',
] as const;

export type PageId = (typeof PAGE_IDS)[number];

export const PAGE_TITLES: Record<PageId, string> = {
  'entity-content': 'Catalog entity content tab',
  page: 'Page',
  'sub-page-1': 'Sub page 1',
  'sub-page-2': 'Sub page 2',
  'sub-page-3': 'Sub page 3',
};

/**
 * Created once when the plugin code is evaluated. It stays the same while the
 * app navigates client side and changes when the browser loads the document
 * again, which makes a full page reload visible on the test pages.
 */
export const APP_INSTANCE_ID = Math.random().toString(36).slice(2, 10);
