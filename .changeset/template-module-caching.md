---
"@fransek/create-start": minor
---

The templates now cache module loaders in the browser. The minimal template keeps each name's greeting, and the full template keeps the auth module's sign-in features for the page's lifetime and the todo list for a minute under a `todos` tag, which every todo write invalidates once it settles. A hover's preload now serves the click, and a page returned to renders without loading again. The `start-module` skill explains how to choose `maxAge` and where tags live.
