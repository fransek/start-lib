# Toasts

`@fransek/start/toast`

Non-blocking notices, raised from a component, a store or anywhere else in the
browser, and announced to screen readers as they arrive.

## Setup

Mount `ToastProvider` once, in the root route:

```tsx
// src/routes/__root.tsx
import { ToastProvider } from "@fransek/start/toast";

<body>
  <main>{children}</main>
  <ToastProvider />
  <Scripts />
</body>;
```

It takes the props of `@fransek/ui`'s `ToastProvider`, except the manager.

## Usage

```ts
import { toast } from "@fransek/start/toast";

toast.success(t.settingsSaved);

const [error] = await saveSettings(values);
if (error) toast.error(error);
```

- `toast.info(title, options?)`, `toast.success(...)` and
  `toast.warning(...)`: return the toast's id.
- `toast.error(appError, options?)`: the error card in toast form: the
  localized error title, the error's `displayMessage` and a button that
  copies its reference id. It is announced at once and stays up for 10
  seconds, and for as long as the dialog that shows the id when copying fails
  is open.
- `toast.close(id?)`: dismisses one toast, or all of them.

`options` are Base UI's toast options (`description`, `timeout`, `priority`,
`actionProps` and so on).

Reach for a toast to report an outcome the user would otherwise miss: a
success the screen does not show, or a failure that leaves the page usable. A
failure that stops a module from rendering belongs to its
[error boundary](module.md#error-boundaries), and one about a field to the
form that holds it.

Only raise toasts in the browser: the manager is module-level, and on the
server it would be shared by every request.
