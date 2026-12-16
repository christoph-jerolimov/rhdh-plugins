---
'@red-hat-developer-hub/backstage-plugin-app-defaults': patch
---

Remove the redundant `BUIProvider` from the app layout wrapper (`appLayoutExtension`). Since Backstage 1.57 the upstream app root already provides the BUI analytics and navigation context to all app root wrappers.
