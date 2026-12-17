---
"@fransek/start": minor
"@fransek/create-start": minor
---

**Breaking:** `@fransek/start/email/email` is now `@fransek/start/email/send`, named after what it exports (`sendEmail`, `canSendEmail`, `isEmailDelivered`, `EmailMessage`). The file paths that repeat their area and are browser-safe or in a server-only area (`error/error`, `config/config`, `seo/seo`, `db/db`, …) are unchanged, but the docs and examples now import them from the area (`@fransek/start/error`, `@fransek/start/config`), which already exports everything in them.

### Migrating

1. Import the email helpers from their new path:

   ```diff
   - import { sendEmail } from "@fransek/start/email/email";
   + import { sendEmail } from "@fransek/start/email/send";
   ```

2. Optionally, import `@fransek/start/<area>/<area>` paths (`error/error`, `config/config`, `seo/seo`, …) from `@fransek/start/<area>`. The old paths still work.
