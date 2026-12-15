# Email

`@fransek/start/email`

Sends [React Email](https://react.email) messages through
[Resend](https://resend.com), or prints them to the console where there is no
provider, so every email flow works in development without one.

## Turning it on

Install `resend`, `react-email` and `@react-email/render`. That is enough for
development: messages are printed to the server's console, links and all.

To deliver them, set `RESEND_API_KEY` and `EMAIL_FROM` (a sender on a domain
verified with Resend, such as `App <hello@example.com>`). In production
without them, sending fails with a `TECHNICAL` error rather than printing,
since a password reset link in the deployment's logs would hand it to anyone
who reads them.

## Sending

Server-only, from `@fransek/start/email/server`:

```tsx
import { sendEmail } from "@fransek/start/email/server";
import { WelcomeEmail } from "./emails/welcome";

const [error] = await sendEmail({
  to: user.email,
  subject: "Welcome",
  react: <WelcomeEmail name={user.name} />,
});
```

`sendEmail({ to, subject, react })` resolves to a `Result`. A plain-text
version is rendered from `react` and sent alongside. A failure to reach Resend
is a `NETWORK` error at `ERROR` severity, and Resend refusing the message an
`EXTERNAL` one; the recipient's address is never put in the error.

Two flags say where email goes:

- `isEmailDelivered`: whether it reaches an inbox (a provider is configured).
  Gate anything that depends on a user receiving mail on this; auth only
  requires verification when it is true.
- `canSendEmail`: whether it goes anywhere at all, the console included. Offer
  a feature whose only path is an email (a password reset) only when this is
  true.

## Layout and theme

- `LinkEmail(props)`: the layout of an email whose point is one link: an intro,
  a button and small print. Props: `lang`, `preview`, `intro`,
  `action: { label, href }` and `footer`. The auth emails use it. It renders the
  application's replacement when it has one
  ([Swapping components](app.md#swapping-components)), and `DefaultLinkEmail`
  otherwise.
- `emailTheme`: the `@fransek/ui` colour tokens as a theme for react-email's
  `<Tailwind>`, so `bg-primary` in an email is the app's primary:

  ```tsx
  import { emailTheme } from "@fransek/start/email";
  import { Tailwind, pixelBasedPreset } from "react-email";

  <Tailwind config={{ presets: [pixelBasedPreset] }} theme={emailTheme}>
    …
  </Tailwind>;
  ```
