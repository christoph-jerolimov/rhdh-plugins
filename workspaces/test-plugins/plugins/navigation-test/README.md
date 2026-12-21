# navigation-test

Fixture plugin to test the routing of the new frontend system (NFS). It only
supports the new frontend system.

## Pages

The plugin adds five pages that all link to each other:

| Page                       | Extension                | Path                                                         |
| -------------------------- | ------------------------ | ------------------------------------------------------------ |
| Catalog entity content tab | `EntityContentBlueprint` | `/catalog/default/component/example-website/navigation-test` |
| Page                       | `PageBlueprint`          | `/navigation-test`                                           |
| Sub page 1                 | `SubPageBlueprint`       | `/navigation-test/sub-page-1`                                |
| Sub page 2                 | `SubPageBlueprint`       | `/navigation-test/sub-page-2`                                |
| Sub page 3                 | `SubPageBlueprint`       | `/navigation-test/sub-page-3`                                |

The page has no content on its own. It renders the header with the sub page
tabs and redirects to the first sub page, which is the default behavior of a
`PageBlueprint` with sub pages.

The entity content tab is available on all entities. The links on the other
pages point to the `example-website` component from the example catalog data
of this workspace.

## Links

Every page links to all five pages, each time with three different techniques:

1. `Link` from `@backstage/ui`
2. `Link` from `@backstage/core-components`
3. A plain HTML `<button>` with an `onClick` handler that calls `navigate()`
   from `useNavigate()` (`react-router-dom`)

The paths are resolved from route refs with `useRouteRef`. The catalog entity
page is resolved from an external route ref that is bound to
`catalog.catalogEntity` by default.

Every page also shows an "App instance" id. It is created once when the plugin
code is loaded, so it stays the same while you navigate client side and changes
when the browser reloads the complete page.

## Getting started

The plugin is added to the app in this workspace. Run `yarn start` in the
workspace root and open [/navigation-test](http://localhost:3000/navigation-test).

## E2E tests

`packages/app/e2e-tests/navigation-test.spec.ts` clicks all links on all pages
and checks that the app routed to the right page without reloading the complete
page.
