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
import { expect, Page, test } from '@playwright/test';
import { TestUtils } from './utils/test-utils';

/**
 * Routing coverage for the navigation-test fixture plugin. The plugin adds a
 * catalog entity content tab, a page and three sub pages. All of them link to
 * each other with three techniques (BUI Link, core-components Link and a plain
 * HTML button that calls navigate()).
 *
 * Every link must route client side. A full page reload would show that the
 * routing of the new frontend system is broken for that technique.
 */

const ENTITY_CONTENT_PATH =
  '/catalog/default/component/example-website/navigation-test';

/**
 * The page (PageBlueprint) has no content on its own, it redirects to its
 * first sub page.
 */
const pages = {
  'entity-content': {
    title: 'Catalog entity content tab',
    path: ENTITY_CONTENT_PATH,
  },
  page: {
    title: 'Sub page 1',
    path: '/navigation-test/sub-page-1',
  },
  'sub-page-1': {
    title: 'Sub page 1',
    path: '/navigation-test/sub-page-1',
  },
  'sub-page-2': {
    title: 'Sub page 2',
    path: '/navigation-test/sub-page-2',
  },
  'sub-page-3': {
    title: 'Sub page 3',
    path: '/navigation-test/sub-page-3',
  },
} as const;

type PageId = keyof typeof pages;

const pageIds = Object.keys(pages) as PageId[];

const techniques = {
  'bui-link': 'BUI Link',
  'core-link': 'core-components Link',
  'html-button': 'HTML button with navigate()',
} as const;

type Technique = keyof typeof techniques;

type DocumentLoads = { count: number };

/**
 * Tracks full page loads in two independent ways:
 *
 * 1. A marker on `window`, it is lost when the browser loads a new document.
 * 2. The number of main frame `load` events, client side routing fires none.
 *
 * The app instance id rendered by the plugin is a third check, see
 * `expectPage`.
 */
async function trackDocumentLoads(page: Page): Promise<DocumentLoads> {
  const loads = { count: 0 };
  page.on('load', () => {
    loads.count += 1;
  });
  await page.evaluate(() => {
    (window as any).__navigationTestMarker = true;
  });
  return loads;
}

async function expectNoDocumentLoad(page: Page, loads: DocumentLoads) {
  expect(
    await page.evaluate(() => (window as any).__navigationTestMarker),
    'window marker is lost, the browser reloaded the complete page',
  ).toBe(true);
  expect(loads.count, 'the browser loaded a new document').toBe(0);
}

async function expectPage(page: Page, pageId: PageId, appInstance?: string) {
  const { title, path } = pages[pageId];
  await expect(page).toHaveURL(url => url.pathname === path);
  await expect(page.getByTestId('nav-test-current-page')).toHaveText(title);
  await expect(page.getByTestId('nav-test-pathname')).toHaveText(path);
  if (appInstance) {
    await expect(page.getByTestId('nav-test-app-instance')).toHaveText(
      appInstance,
    );
  }
}

async function clickLink(page: Page, technique: Technique, target: PageId) {
  await page.getByTestId(`nav-test-${technique}-${target}`).click();
}

test.describe('Navigation test plugin', () => {
  test.beforeEach(async ({ page }) => {
    test.info().annotations.push({
      type: 'component',
      description: 'test-plugins-navigation',
    });
    await new TestUtils(page).loginAsGuest();
    // Wait until the sign-in is completed. A page.goto() right after the click
    // on "Enter" would load the sign-in page again.
    await expect(
      page
        .getByTestId('sidebar-root')
        .getByRole('link', { name: 'Navigation Tests' }),
    ).toBeVisible();
  });

  for (const [technique, techniqueTitle] of Object.entries(techniques) as [
    Technique,
    string,
  ][]) {
    test(`${techniqueTitle} routes between all pages without a page reload`, async ({
      page,
    }) => {
      // The only full page load of this test.
      await page.goto(ENTITY_CONTENT_PATH);
      await expectPage(page, 'entity-content');

      const appInstance = await page
        .getByTestId('nav-test-app-instance')
        .innerText();
      expect(appInstance).not.toBe('');
      const loads = await trackDocumentLoads(page);

      for (const source of pageIds) {
        for (const target of pageIds) {
          if (source === target) {
            continue;
          }
          await test.step(`${source} -> ${target} -> ${source}`, async () => {
            // Forward, the first iteration starts on the entity content tab.
            await clickLink(page, technique, source);
            await expectPage(page, source, appInstance);

            await clickLink(page, technique, target);
            await expectPage(page, target, appInstance);

            // And back again with a link of the target page.
            await clickLink(page, technique, source);
            await expectPage(page, source, appInstance);

            await expectNoDocumentLoad(page, loads);
          });
        }
      }
    });
  }

  test('browser back and forward keep the app loaded', async ({ page }) => {
    await page.goto(ENTITY_CONTENT_PATH);
    await expectPage(page, 'entity-content');

    const appInstance = await page
      .getByTestId('nav-test-app-instance')
      .innerText();
    const loads = await trackDocumentLoads(page);

    // Use another technique for every step.
    await clickLink(page, 'bui-link', 'sub-page-2');
    await expectPage(page, 'sub-page-2', appInstance);
    await clickLink(page, 'core-link', 'sub-page-3');
    await expectPage(page, 'sub-page-3', appInstance);
    await clickLink(page, 'html-button', 'entity-content');
    await expectPage(page, 'entity-content', appInstance);

    await page.goBack();
    await expectPage(page, 'sub-page-3', appInstance);
    await page.goBack();
    await expectPage(page, 'sub-page-2', appInstance);
    await page.goBack();
    await expectPage(page, 'entity-content', appInstance);

    await page.goForward();
    await expectPage(page, 'sub-page-2', appInstance);
    await page.goForward();
    await expectPage(page, 'sub-page-3', appInstance);
    await page.goForward();
    await expectPage(page, 'entity-content', appInstance);

    await expectNoDocumentLoad(page, loads);
  });

  test('the sub page tabs and the sidebar route without a page reload', async ({
    page,
  }) => {
    const sidebar = page.getByTestId('sidebar-root');
    const loads = await trackDocumentLoads(page);

    // The page redirects to its first sub page.
    await sidebar.getByRole('link', { name: 'Navigation Tests' }).click();
    await expectPage(page, 'page');
    const appInstance = await page
      .getByTestId('nav-test-app-instance')
      .innerText();

    for (const pageId of ['sub-page-2', 'sub-page-3', 'sub-page-1'] as const) {
      await page.getByRole('tab', { name: pages[pageId].title }).click();
      await expectPage(page, pageId, appInstance);
    }

    await expectNoDocumentLoad(page, loads);
  });

  test('detects a full page reload', async ({ page }) => {
    // Guards the checks above, they must fail when the page does reload.
    await page.goto(ENTITY_CONTENT_PATH);
    await expectPage(page, 'entity-content');
    const appInstance = await page
      .getByTestId('nav-test-app-instance')
      .innerText();
    const loads = await trackDocumentLoads(page);

    await page.reload();
    await expectPage(page, 'entity-content');

    expect(loads.count).toBe(1);
    expect(
      await page.evaluate(() => (window as any).__navigationTestMarker),
    ).toBeUndefined();
    await expect(page.getByTestId('nav-test-app-instance')).not.toHaveText(
      appInstance,
    );
  });
});
