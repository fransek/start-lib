---
name: start-module
description: >-
  Add a feature to an @fransek/start app the way its architecture expects: a
  self-contained module under src/modules/<name> with a view wrapped in the
  module shell, its own strings, an API client and loader, and a Hono
  controller, service and repository, plus the page and the mount in
  src/server/app.ts. Use when asked to add a feature, page, endpoint, form or
  data model, or to remove one.
---

# Adding a module

The app is composed of **modules**: vertical slices that each own everything
from their queries to their rendered UI. A page arranges modules and starts
their loaders; the API server mounts their controllers. Neither holds feature
logic. Three properties follow, and are what the rules below protect:

- **A module is safe to drop anywhere.** It brings its own data, strings, and
  error and loading states.
- **A feature is changed in one directory**, and deleted by deleting it.
- **Failures are values.** Every layer returns a `Result` (see `start-errors`).

The full template's `src/modules/todos` is a working module with every layer
but the gateway, and its tests. `start-architecture` explains what each layer
is responsible for and why. Read `start-app` first for imports and the
API, and `start-features` if the module needs a database or auth that the app
does not have yet.

## Layout

```
src/modules/<name>/
├── <name>.tsx            View, the entry point, wrapped with createModule
├── components/           View sub-components, once the view outgrows one file
├── lib/
│   ├── translations.ts   Content: the module's strings
│   ├── store.ts          State, if the view's own state is not enough
│   ├── client.ts         API client; the loader is one of its functions
│   └── schemas.ts        Form schemas, only for a module with no controller
└── server/
    ├── controller.ts     Routing, validation, serialization
    ├── service.ts        Business rules and who is asking
    ├── repository.ts     Database queries
    ├── gateway.ts        Calls to anything outside the app
    └── schemas.ts        Request schemas, shared with the form
```

Add only the layers the feature needs, from the view down, and stop as soon
as the rest would be empty: a module may stop at the view, the state or the
API client, but may not have a repository nothing calls. The service is the
one layer that may be skipped while those below it remain, when the module
reads one source and decides nothing about the result. Add it the moment a
second source or a real decision appears, and needing to know who is asking
is one.

**A module never imports another module**, and never calls another module's
endpoint through `api.<other>`. What two modules share goes in
`src/shared/` (created when a second module first needs it), shared
presentational components in `src/components/`, and tables in
`src/db/schema.ts`. Pages and `src/server/app.ts` may import modules.
To render a module inside another, the page passes it in as a prop
(`start-architecture`, "A module inside another").

## Example: a notes module

This assumes the database and auth are on (`start-features`). Imports inside
the app are relative.

**Table**, in `src/db/schema.ts`, then run the `db:generate` and `db:migrate`
scripts and commit the migration:

```ts
export const notes = pgTable(
  "notes",
  {
    id: serial().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    text: text().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("notes_user_id_idx").on(table.userId)],
);
```

**Repository** (`server/repository.ts`): every query goes through `runQuery`,
which turns a driver failure into a `DATABASE` error, and selects only the
columns the view renders. No decisions: an empty result is a fact, not yet a
not-found.

```ts
import { db, runQuery } from "@fransek/start/db";
import { desc, eq } from "drizzle-orm";
import { notes } from "../../../db/schema";

async function getNotes(userId: string) {
  return await runQuery(
    "Getting notes",
    db.query.notes.findMany({
      columns: { id: true, text: true },
      where: eq(notes.userId, userId),
      orderBy: [desc(notes.createdAt), desc(notes.id)],
      limit: 100,
    }),
    { userId },
  );
}

async function createNote(userId: string, text: string) {
  return await runQuery(
    "Creating note",
    db
      .insert(notes)
      .values({ userId, text })
      .returning({ id: notes.id, text: notes.text }),
    { userId },
  );
}

export default { getNotes, createNote };
```

Scope writes to the owner in the query itself
(`where(and(eq(notes.id, id), eq(notes.userId, userId)))`), so no path to it
can touch someone else's row.

**Service** (`server/service.ts`): resolves the actor from the session
itself, with `requireUser` (signed-out is a 401) or `getUser` (signed-out is
`null`, for data a visitor may read), and never takes a user id from the
controller.

```ts
import { requireUser } from "@fransek/start/auth/session";
import { AppError } from "@fransek/start/error";
import { Result } from "evercatch";
import repository from "./repository";

async function getNotes() {
  const [userError, user] = await requireUser();
  if (userError) return Result.err(userError);
  return await repository.getNotes(user.id);
}

async function createNote(text: string) {
  const [userError, user] = await requireUser();
  if (userError) return Result.err(userError);

  const [error, rows] = await repository.createNote(user.id, text);
  if (error) return Result.err(error);

  const note = rows.at(0);
  if (!note) {
    return Result.err(
      new AppError("Insert returned no rows", AppError.Type.DATABASE, {
        description: "Creating note",
        context: { userId: user.id },
      }),
    );
  }
  return Result.ok(note);
}

export default { getNotes, createNote };
```

**Request schemas** (`server/schemas.ts`), with messages from the module's
strings so the form and the endpoint reject the same input with the same
words:

```ts
import { getTranslation } from "@fransek/start/i18n";
import z from "zod";
import { translations } from "../lib/translations";

export const MAX_NOTE_LENGTH = 500;

const t = () => getTranslation(translations);

export const createNoteSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { error: () => t().empty })
    .max(MAX_NOTE_LENGTH, { error: () => t().tooLong(MAX_NOTE_LENGTH) }),
});
```

**Controller** (`server/controller.ts`): validates, hands over to the service,
serializes. It decides status codes and nothing else. One chained expression,
so its type reaches `AppType`.

```ts
import { validatePayload } from "@fransek/start/api";
import { response } from "@fransek/start/api/response";
import { Hono } from "hono";
import { createNoteSchema } from "./schemas";
import service from "./service";

export const notesController = new Hono()
  .get("/", async (c) => response.json(c, await service.getNotes()))
  .post("/", validatePayload("json", createNoteSchema), async (c) => {
    const { text } = c.req.valid("json");
    return response.json(c, await service.createNote(text), 201);
  });
```

Mount it in `src/server/app.ts`, on the same chain as the others:
`.route("/notes", notesController)`. Until then the client cannot see it.

**API client** (`lib/client.ts`): thin, stateless functions over the typed
client. The loader is the one that fetches initial data, from a `GET` route.

```ts
import { api, resultOf } from "@fransek/start/api";

async function getNotes() {
  return await resultOf(api.notes.$get());
}

async function createNote(text: string) {
  return await resultOf(api.notes.$post({ json: { text } }));
}

export default { getNotes, createNote };
```

**Content** (`lib/translations.ts`): every string the module renders, typed
by the base locale so a missing key in another is a type error
(`const sv: typeof en = { ... }`).

```ts
import { useTranslation } from "@fransek/start/i18n";

const en = {
  title: "Notes",
  inputLabel: "New note",
  add: "Add",
  none: "No notes yet.",
  empty: "Write something first",
  tooLong: (max: number) => `A note can be at most ${max} characters`,
};

export const translations = { en };

export const useNotesTranslations = () => useTranslation(translations);
```

With more than one locale in `start.config.ts`, `translations` needs every one
of them.

**View** (`notes.tsx`): layout, presentation, and wiring events to state. No
business rules, no data access, no literal strings. `createModule` wraps it in
the module shell (error boundary with a localized retry, suspense with the
loading state) and exposes the loader as `Notes.loader`.

```tsx
import { useDataOrThrow } from "@fransek/start/api";
import type { AppError } from "@fransek/start/error";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { useRouter } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { useState } from "react";
import client from "./lib/client";
import { useNotesTranslations } from "./lib/translations";

export type NotesProps = ModuleProps<"section", typeof client.getNotes>;

function Notes({ data, ...props }: NotesProps) {
  const t = useNotesTranslations();
  const notes = useDataOrThrow(data);
  const router = useRouter();
  const [error, setError] = useState<AppError | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const [createError] = await client.createNote(
      String(new FormData(form).get("text")),
    );
    if (createError) return setError(createError);
    setError(null);
    form.reset();
    await router.invalidate();
  }

  return (
    <section {...props}>
      <h2>{t.title}</h2>
      <form onSubmit={(event) => void handleSubmit(event)}>
        <input name="text" aria-label={t.inputLabel} />
        <button type="submit">{t.add}</button>
        {error && (
          <p role="alert">
            {error.getValidationErrorByPath("text") ?? error.displayMessage}
          </p>
        )}
      </form>
      {notes.length > 0 ? (
        <ul>
          {notes.map((note) => (
            <li key={note.id}>{note.text}</li>
          ))}
        </ul>
      ) : (
        <p>{t.none}</p>
      )}
    </section>
  );
}

export default createModule(Notes, { loader: client.getNotes });
```

Pass `cache: { maxAge, tags }` to `createModule` to reuse loader data in the
browser for a while, so a hover's preload serves the click and a page returned
to renders at once. A loader's failures are never kept, and every cache is
emptied when the session changes. Pick `maxAge` by how the data changes:
`Infinity` for what is fixed while the page is open (a deployment's features),
seconds to minutes for what other people or devices change. A write drops the
entries it made stale with `invalidateTags(...)` from `@fransek/start/cache`,
after it settles and whether or not it failed. A tag lives in the module that
writes it (`lib/cache.ts`) until a second module shows that data, then in
`src/shared/cache/tags.ts`.

**Page**: under `src/routes/$locale/` when the app has more than one locale
(the full template), otherwise under `src/routes/`. It starts the loader
**without awaiting** it, so the module suspends on its own while the rest of
the page renders, and gives the page its `seo` head. A page that needs a
session calls `requireSignedIn` in `beforeLoad`, which redirects a signed-out
visitor to sign in with the page as `?redirect=`; the sign-in page sends a
signed-in visitor on with `redirectSignedIn` and reads the path back through
`returnPath`, which accepts only a path on this site.

```tsx
import { requireSignedIn } from "@fransek/start/auth";
import { seo } from "@fransek/start/seo";
import { createFileRoute, redirect } from "@tanstack/react-router";
import Notes from "../../modules/notes/notes";

export const Route = createFileRoute("/$locale/notes")({
  // Signed out, the visitor signs in and is sent back here. The context's
  // `session` is then the signed-in user, for `Route.useRouteContext()`.
  beforeLoad: (options) =>
    requireSignedIn(options, {
      signIn: (returnTo) =>
        redirect({
          to: "/$locale/sign-in",
          params: options.params,
          search: { redirect: returnTo },
        }),
    }),
  loader: () => ({ notes: Notes.loader() }),
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Notes" },
      description: { en: "Your notes." },
    }),
  component: NotesPage,
});

function NotesPage() {
  const { notes } = Route.useLoaderData();
  return <Notes data={notes} />;
}
```

Await a loader only when the page's own behaviour depends on the outcome (a
profile page that must become a 404), and even then start the others first.
Pages hold no feature logic and no module strings.

## State

The view's own React state is enough for a simple form, as above. When an
interaction becomes a sequence (validate, update optimistically, call the
client, roll back), move it to `lib/store.ts`, a `createStore` from
`dharma-core` that the view reads with `useStore` from `dharma-react`. The
store is the only layer besides the loader that calls the API client, it
exposes state and actions rather than requests, and it holds failures as
values. Make it **global** (one instance at module level) unless it is built
from loader data or the module renders more than once with separate state.

```ts
// src/modules/notes/lib/store.ts
import type { AppError } from "@fransek/start/error";
import type { FieldState } from "@fransek/form";
import { createFieldState } from "@fransek/form";
import { createStore } from "dharma-core/createStore";
import client from "./client";

export const notesStore = createStore({
  initialState: {
    draft: createFieldState(""),
    error: null as AppError | null,
  },
  // Global state outlives the view: start the next visit clean.
  onDetach: ({ reset }) => reset(),
  actions: ({ get, set }) => ({
    setDraft: (draft: FieldState<string>) => set({ draft }),
    save: async () => {
      const [error] = await client.createNote(get().draft.value);
      set(error ? { error } : { error: null, draft: createFieldState("") });
    },
  }),
});

export const { setDraft, save } = notesStore.actions;
```

The view reads it with `const { draft, error } = useStore(notesStore)`,
or a selector (`useStore(notesStore, (s) => s.error)`) to re-render on
less. A store built from loader data is created per load instead:
`useMemo(() => createNotesStore(notes), [notes])`, so a reload replaces it
(the todos module in the full template does this). Test a store directly in
`lib/store.test.ts`, mocking `./client`, and call `store.reset()` after each
test of a global one.

To refresh after a write, either update the store from the response, or
reload the route's loaders with `router.invalidate()`. A view that offers a
retry of its own calls `useModuleContext().reloadModule()` from
`@fransek/start/module`, the shell's retry.

Two modules that must react to each other talk through an event bus in
`src/shared/<subject>/` (`createEventBus`, `useEvent` from
`@fransek/start/event`), never by importing each other. Check first that they
are really two modules.

## Forms

Forms with fields to validate use `@fransek/form`: `<Form>` runs every
field's validators on submit and calls `onSubmit` only when all pass, and
the form components in `@fransek/start/form` (`FormInput`, `FormSelect`,
`FormCheckbox` and so on) bind a field to its `@fransek/ui` control: pass the
field's `state`, `onChange` and `validation`, and any other prop goes to the
control. They set the value, handlers, error and focus themselves, and are
read-only while the form submits. A control without one takes
`useFormControl`, or `<Field>` and its render prop. Validate with the same zod schema the endpoint uses,
through `zodValidator` from `@fransek/form/zod`. Each field's `FieldState`
lives where the rest of the form's state does: in the store when there is
one, otherwise `useState(createFieldState(""))`. A field the server rejects
goes back into its state with `setErrorMessage(state, message)`.

```tsx
import { Form, FormState } from "@fransek/form";
import { zodValidator } from "@fransek/form/zod";
import { FormInput } from "@fransek/start/form";
import { createNoteSchema } from "../server/schemas";
import { notesStore, save, setDraft } from "./lib/store";

// In the view:
const draft = useStore(notesStore, (s) => s.draft);

<Form noValidate onSubmit={save}>
  <FormInput
    label={t.inputLabel}
    state={draft}
    onChange={setDraft}
    validation={{ onSubmit: zodValidator(createNoteSchema.shape.text) }}
  />
  <FormState>
    {({ isSubmitting }) => (
      <Button type="submit" disabled={isSubmitting}>
        {t.add}
      </Button>
    )}
  </FormState>
</Form>;
```

`noValidate` leaves the messages to the schema, in the app's language, rather
than the browser's. `<FormState>` knows when an async `onSubmit` is in flight,
so the store needs no pending flag of its own. The full template's `auth`,
`reset-password` and `todos` modules are worked examples.

A field that validates `onChange` shows its error on blur, and the blur of a
click on a submit button below it would push the button out from under the
pointer and lose the click. Give such a button
`onMouseDown={(event) => event.preventDefault()}`, as the full template's
`auth` does, so focus stays in the field until the click submits. A button
beside the input, as in `todos`, needs none.

## Checklist

Inside the module:

1. Entry file wrapping the view with `createModule`.
2. Strings in `lib/translations.ts` from the start.
3. Only the layers the feature needs.
4. A global store, unless one of the two reasons for a per-instance one applies.
5. Initial data: a `GET` route, a client function, `createModule(View, { loader })`,
   and a page that starts it without awaiting.
6. Every import points at the module itself, the package, `src/shared`,
   `src/components` or `src/db`, never at another module.

Outside it, which is the whole cost:

7. Its tables in `src/db/schema.ts`, then `db:generate` and `db:migrate`.
8. Its controller mounted in `src/server/app.ts`.
9. Its page, with a `seo` head and, if it needs a session, a `beforeLoad`
   redirect.
10. Its public pages in `src/routes/sitemap[.]xml.ts`, if crawlers should find
    them.

Then run the `typecheck` and `build` scripts; the build regenerates
`src/routeTree.gen.ts`.

## Tests

The templates run Vitest. Colocate
tests as `<file>.test.ts`, each targeting one layer with the layer
below it mocked: a service test mocks the repository and
`@fransek/start/auth/session`, a controller test mocks the service. Assert the
contract callers depend on: that the repository selects only rendered
columns, that the service reports a missing row as `NOT_FOUND`.

A view or component test renders with Testing Library under happy-dom, which
the file opts into with `// @vitest-environment happy-dom` as its first line;
mock `useParams` from `@tanstack/react-router` when nothing renders a router,
since translations read the `$locale` param.

## Removing a module

Delete `src/modules/<name>/` and its page, unmount its controller, remove its
sitemap entries and any cache tags, remove its tables and generate a
migration (drop them in a later deploy than the one that stops reading
them), and delete anything in `src/shared` or `src/components` that only it
used. Typecheck catches the page and links; nothing catches the rest.
