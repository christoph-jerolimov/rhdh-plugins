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

import { expect, test, type Page } from '@playwright/test';

/**
 * Verifies the routing of the new frontend system with the app-defaults
 * overrides, using the routing demo plugin of the dev app
 * (packages/app/src/modules/routing-demo): a catalog entity content tab, a
 * page, and three sub-pages that all link to each other with three different
 * link techniques.
 */

const PAGES = {
  'entity-tab': '/catalog/default/component/example-website/routing-demo',
  page: '/routing-demo-page',
  'sub-page-one': '/routing-demo/one',
  'sub-page-two': '/routing-demo/two',
  'sub-page-three': '/routing-demo/three',
} as const;

type PageId = keyof typeof PAGES;

const PAGE_IDS = Object.keys(PAGES) as PageId[];

/** BUI Link, core-components Link, and HTML button with `navigate()`. */
const TECHNIQUES = ['bui', 'core', 'button'] as const;

declare global {
  interface Window {
    routingDemoMarker?: string;
  }
}

/** Counts full document loads of the page from now on. */
function countDocumentLoads(page: Page): () => number {
  let loads = 0;
  page.on('load', () => {
    loads += 1;
  });
  return () => loads;
}

/** Opens a page directly and signs in as guest, which keeps the URL. */
async function openAsGuest(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole('button', { name: 'Enter' }).click();
}

async function expectDemoPage(page: Page, id: PageId) {
  await expect(page).toHaveURL(new RegExp(`${PAGES[id]}/?$`));
  await expect(page.getByTestId('routing-demo')).toHaveAttribute(
    'data-page',
    id,
  );
}

/**
 * A full page reload creates a new `window`, which drops the marker. The
 * marker surviving proves the navigation was handled client-side.
 */
async function expectNoReload(page: Page, marker: string) {
  expect(await page.evaluate(() => window.routingDemoMarker)).toBe(marker);
}

test.describe('Routing demo', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.info().annotations.push({
      type: 'component',
      description: 'app-defaults',
    });
    // Routing does not depend on the language, one locale is enough.
    test.skip(testInfo.project.name !== 'en', 'Only runs for the en locale');
  });

  for (const technique of TECHNIQUES) {
    test(`navigates between all pages without a reload (${technique})`, async ({
      page,
    }) => {
      test.setTimeout(60 * 1000);

      await openAsGuest(page, PAGES[PAGE_IDS[0]]);
      await expectDemoPage(page, PAGE_IDS[0]);

      const marker = `routing-demo-${technique}`;
      await page.evaluate(value => {
        window.routingDemoMarker = value;
      }, marker);
      const documentLoads = countDocumentLoads(page);

      // Follow every link in both directions: for each pair of pages go
      // from the source to the target and then back again.
      let current: PageId = PAGE_IDS[0];
      const goTo = async (target: PageId) => {
        if (target === current) return;
        await page.getByTestId(`routing-demo-${technique}-${target}`).click();
        await expectDemoPage(page, target);
        await expectNoReload(page, marker);
        current = target;
      };

      for (const source of PAGE_IDS) {
        for (const target of PAGE_IDS) {
          if (source === target) continue;
          await goTo(source);
          await goTo(target);
        }
      }

      expect(documentLoads()).toBe(0);
    });
  }

  test('browser back and forward keep the app loaded', async ({ page }) => {
    await openAsGuest(page, PAGES[PAGE_IDS[0]]);
    await expectDemoPage(page, PAGE_IDS[0]);

    const marker = 'routing-demo-history';
    await page.evaluate(value => {
      window.routingDemoMarker = value;
    }, marker);
    const documentLoads = countDocumentLoads(page);

    // Visit all pages, alternating the link technique.
    for (const [index, target] of PAGE_IDS.entries()) {
      if (index === 0) continue;
      const technique = TECHNIQUES[index % TECHNIQUES.length];
      await page.getByTestId(`routing-demo-${technique}-${target}`).click();
      await expectDemoPage(page, target);
    }

    for (const target of [...PAGE_IDS].reverse().slice(1)) {
      await page.goBack();
      await expectDemoPage(page, target);
      await expectNoReload(page, marker);
    }

    for (const target of PAGE_IDS.slice(1)) {
      await page.goForward();
      await expectDemoPage(page, target);
      await expectNoReload(page, marker);
    }

    expect(documentLoads()).toBe(0);
  });

  test('the sub-pages page redirects to its first sub-page', async ({
    page,
  }) => {
    await openAsGuest(page, '/routing-demo');
    await expectDemoPage(page, 'sub-page-one');
  });
});
