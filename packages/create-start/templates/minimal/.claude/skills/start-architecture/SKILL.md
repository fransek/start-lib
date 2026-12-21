---
name: start-architecture
description: >-
  The architecture of an @fransek/start app: modules as vertical slices, what
  each layer (view, content, state, API client, loader, controller, service,
  repository, gateway) is responsible for, the page and API server around
  them, and which parts of src may import which. Read before deciding where
  new code belongs, moving feature code, or reviewing whether code is in the
  right place.
---

# Architecture

How the app is structured, what each layer is responsible for, and which
rules hold across all of them. The foundations the layers are built on (the
error model, the API seam, i18n, the module shell, the database client) come
from `@fransek/start`; `start-app` covers using them, and `start-module` walks
through building a module layer by layer.

## Overview

The app is composed of **modules**: self-contained vertical slices of
functionality, each owning everything from its database queries up to its
rendered UI. A page is an arrangement of modules, and the API server is an
aggregation of the API slices modules expose. Neither owns feature logic
itself.

Three properties follow from that, and are what the rest of this document
protects:

**A module is safe to drop anywhere.** It brings its own data, its own
strings, its own error and loading states. Placing one on a page is a matter
of rendering it and handing it its data, never of the page knowing how the
feature works.

**A feature is changed in one directory.** The layers of a module sit next to
each other rather than in per-layer top-level folders, so the code that
changes together lives together, and deleting a feature means deleting a
directory.

**Failures are values with a known shape.** Every layer returns a `Result`
rather than throwing across a boundary, so a failure keeps its meaning as it
travels from a database driver to a rendered message.

## How a request reaches a module

Two paths lead into a module's server side, and both go through the API:

- **Initial data** runs page → loader → API server → controller → service.
  The loader is one of the module's API client functions, and the page starts
  it itself, so data is on its way before the module renders.
- **Interaction** runs view → state → API client → API server → controller →
  service. Everything the user does after the first render takes this path.

Both reach the service, the one layer that may be skipped (see
[Service](#service)). Below it, the repository talks to the database and the
gateway to anything outside the app. The view also reads content, the
module's localized strings, which calls nothing.

## Top-level elements

`src` is divided into a handful of elements, each with a single job:

- **`src/modules`**: the feature modules, the subject of most of this
  document.
- **`src/routes`**: the page and API route tree. Pages live here.
- **`src/server`**: the API server, which mounts every module's controller.
- **`src/shared`**: what modules share without owning it: event contracts,
  types two modules speak in, helpers several of them use the same way. It
  does not exist until a second module needs something: a helper with one
  caller belongs in that module.
- **`src/components`**: presentational components used by more than one
  module, also created when first needed.
- **`src/db`**: the table declaration, `schema.ts`, once the app has a
  database.
- The files directly in `src` (`server.ts`, `start.ts`, `router.tsx`) are the
  entry points TanStack Start looks for.

What every app built on the package needs (errors, the API client, i18n, the
module shell, auth, the database client) is imported from `@fransek/start`,
not kept in `src`. Beside `src`, `start.config.ts` holds what makes the app
this app (its name, locales and theme), `start.translations.ts` the strings
the package shows a user, and `src/start.components.tsx`, when it exists, the
package components the app swaps for its own.

## Dependency rules

A layer may depend only on the layers below it in its own module, plus the
package, `src/shared`, `src/components` and `src/db`. Between elements the
directions are enforced rather than merely documented:
`eslint-plugin-boundaries` in `eslint.config.js` denies every dependency it
does not list, so a violation fails `pnpm lint`. That config is the
authoritative list, with the reason for each allowance beside it. An app
whose `eslint.config.js` predates it has no such check, and the rules hold
all the same. The rules
that shape the architecture:

- **A module never imports another module.** Two modules that need the same
  thing share it through `src/shared` or `src/components`, and read the same
  tables through `src/db`. That is what keeps a module droppable and
  deletable.

  Calling another module's endpoint counts as importing it, even though ESLint
  cannot see it. The typed RPC client is typed by `AppType`, so a module whose
  client calls `api.<other-module>` stops typechecking when that
  module's controller goes: the coupling the rule exists to prevent, routed
  through the client. Where two modules offer the same operation, share the
  query under `src/shared` and let each keep its own endpoint.

- **The application layer composes modules and does not reach past them.**
  Pages and the API server may import modules, but not `src/db`: a table
  reached from there is data access that skipped the repository that owns it.
- **The API server has no UI.** It may not import components or routes; the
  route tree imports it to serve it, never the other way round.
- **`src/db` sits at the bottom.** Everything above is typed against it, so it
  may import nothing of the app's.

## Application layer

The application layer is everything outside the modules: the route tree and
the API server. It composes modules and owns nothing a module could own
itself.

### Request handling

Every request enters through TanStack Start, and every API request is then
handed to Hono:

- **TanStack Start** owns the entry and exit of every request: `src/server.ts`
  builds the per-request context and sets the security headers on every
  response. It also runs pages end to end: routing, loaders and server
  rendering.
- **Hono** (`src/server/app.ts`, reached through the catch-all
  `src/routes/api/$.ts`) owns everything from middleware to endpoint for
  `/api/*`, Better Auth's endpoints included once auth
  is on. A new server endpoint is a Hono route, never a
  TanStack server function or server route.

**The request context is the single source of request data**: the request id
and the values derived from the request, such as the locale, the origin and, with auth on,
the signed-in user. Code reads
them through the package's accessors, never by reading a header or cookie
itself. Controllers read the same context, so `c.req` is only for what Hono
owns: the validated body, params and query.

### Page

A route under `src/routes/`, or `src/routes/$locale/` once the app has a URL
per locale. Responsible for arranging modules on a screen and
for starting the loaders of the modules it renders.

A page starts each module's loader and hands the result to the module as its
data. It normally does so **without awaiting**, so the module suspends on its
own and the rest of the page renders without waiting for it. That is the only
place the page calls the loader: the module's retry reloads the route, and
the router reruns the loader.

Awaiting is the exception, reserved for a page whose own behaviour depends on
the outcome: a profile page that must become a not-found page when the
profile does not exist, say. Even then, loaders the page does not branch on
are started first, so their requests overlap.

Pages carry no feature logic, no data access, and no strings belonging to a
module. The exception is the page's own `seo` title and description, which
describe the page rather than the feature on it, and so are written at the
call site in every locale.

#### A module inside another

A module that shows another module inside its own layout does not import it.
The page passes it in, as a `ReactNode` prop or `children`, and starts the
loaders of both:

```tsx
<Todos data={todos} sidebar={<Notes data={notes} />} />
```

The outer module decides where the slot goes and knows nothing about what
fills it. It takes the prop out before spreading the rest onto its element.
Where it has to supply a value, such as the id of the row being rendered, the
prop is a function:

```tsx
<Todos
  data={todos}
  renderNotes={(todoId) => <Notes data={notes} todoId={todoId} />}
/>
```

The loader still runs in the route, once for all the rows, and never inside
that function, which would start a request on every render.

A failure in the inner module leaves the outer one standing, but not the
reverse: while the outer module is suspended or failed, nothing inside it
renders. Modules that must not depend on each other that way go side by side
on the page. If the inner piece is only presentation, with no data or state of
its own, it is a component in `src/components`, which modules import directly.

### API server

`src/server/app.ts`. A Hono app under `/api` that mounts each module's
controller under its own path, and applies the concerns that are global by
nature: error and not-found handling, CSRF protection, and,
as features are turned on, analytics, CORS, a body limit and the auth
endpoints. Its route
type, `AppType`, is the contract the typed RPC client is built from, which is
what makes a change to a controller surface as a type error at every call
site.

**CSRF is this layer's job.** Every read and write the app makes reaches the
server through it, so the protection is applied here once.

With auth on, **the actor comes from the session.** Every write, and every read of private
data, resolves its user there, through `@fransek/start/auth/server`: a route
that took an owner from the payload or the path would let anyone act as
anyone.

It serves server rendering as well as the browser. A loader runs on the
server for the first render and in the browser after it, and on the server
the RPC client calls this app in-process, inside the page's request.

## Module layer

A module is a directory under `src/modules` named after the feature. Its files
are organised by where they run:

```
src/modules/<name>/
├── <name>.tsx            View, the module's entry point
├── components/           View sub-components, if the view is large enough to split
├── lib/                  Client-side layers
│   ├── translations.ts     Content
│   ├── store.ts            State
│   ├── client.ts           API client, the loader among its functions
│   └── schemas.ts          Form schemas, for a module with no controller
└── server/               Server-side layers
    ├── controller.ts       Controller
    ├── service.ts          Service
    ├── repository.ts       Repository
    ├── gateway.ts          Gateway
    └── schemas.ts          Request schemas, shared with the form where it validates the same input
```

Not every module has every layer. **A layer may be omitted only if the layers
it calls are also omitted.** A module may stop at the state, at the API
client, or at the view; it may not have state that no view reads, or a
repository that nothing calls. The service is the one exception: it may be
bypassed while the layers below it remain.

### View

`<name>.tsx`, plus `components/` when it grows past one file. Responsible for
rendering the module's UI and handling user interaction. It holds layout,
presentation, and the wiring between user events and state. It holds no
business rules, no data access, and no literal user-facing strings.

The entry file wraps the view with `createModule` from
`@fransek/start/module`: an error boundary with a localized fallback and a
retry that reloads the route, and a suspense boundary with a pending state.
The shell is what makes a module safe to place anywhere: a failure inside it
degrades that module, not the page. A module whose parts fail independently
may nest its own boundary around the part that can fail; it still recovers
through the module's one retry, which a view reaches through
`useModuleContext`.

A module that receives loader data decides what a failure looks like: either
escalate every failure to the boundary, or handle it and still render
something useful.

### Content

`lib/translations.ts`. The module's strings, declared once per supported
locale and typed so that a missing key is a type error. The view reads them
with a hook; code outside React, such as a message built on the server, reads
them with `getTranslation`. Strings belong to whatever renders them: a module
owns its own, and so does a shared component in `src/components`.

### State

`lib/store.ts`. The module's state and the client-side transitions over it,
once the view's own React state is not enough. State is where an interaction
becomes a sequence: validate, apply an optimistic update, call the API
client, roll back or reconcile. Apart from the loader, it is the only layer
that calls the API client, and it exposes state and actions to the view,
never a request or a response. Failures are held as values, leaving the view
to choose between rendering the message inline and escalating to the
boundary.

**A store is global by default**: one instance at module level, so every
component in the module reads and writes the same state. Creating one per
rendered instance needs one of two reasons: it is built from loader data, or
the module renders more than once at a time with separate state. Global state
outlives a mount, so where that is unwanted the store resets itself when its
last subscriber leaves.

#### Crossing module boundaries

An interaction in one module sometimes has to show up in another. Neither may
reach into the other, so what passes between them goes in `src/shared`.
Before reaching for that, check that the boundary is real: two modules that
are always on screen together, and only ever talk about one subject, are
usually one.

Where the boundary is real, prefer in order:

1. **An event** (`createEventBus` from `@fransek/start/event`). The module
   where the interaction happens announces it; the module that renders the
   result listens and keeps what it needs in its own state.
2. **State neither module owns**, read and written by both, only where the
   state really has no single owner.
3. **Reloading the page's loaders** with `router.invalidate()`, where the
   change is too broad to describe locally.

A feature's own state never belongs in `src/shared`, however plausible a
second reader sounds.

### API client

`lib/client.ts`. A thin, stateless set of functions over the typed RPC
client, each returning a `Result`, so a rejected request, an error response
and an unparseable body all arrive in the same shape. A call to a third-party
browser SDK belongs here too, wrapped the same way.

### Loader

One of the API client's functions: the one that fetches the module's initial
data, from a `GET` route on the module's controller. The module hands it to
`createModule`, which exposes it to pages as `Module.loader`, so a page never
imports it separately. Either way it runs, it is a request to the controller,
so the input is validated, the viewer comes from the session, and a failure
has a status like any other call's.

### Controller

`server/controller.ts`. Routing, validation and serialization of the module's
slice of the API. Each route validates its input, hands it to the service,
and serializes the returned `Result`. Controllers decide status codes and
nothing else. Request schemas live in `server/schemas.ts`, and the view may
import one to validate the same field in a form, so the two never disagree.

A controller is reachable only once it is mounted in `src/server/app.ts`.

### Service

`server/service.ts`. Server-side business logic and orchestration: combining
repositories or gateways, enforcing a rule, turning an ambiguous result into
a definite one (an empty row set into a not-found, say). It composes `Result`
values and returns one; it never touches a database driver or an HTTP client.

Who is asking is one of those decisions, so the service resolves the actor
itself, with `getUser` or `requireUser` from `@fransek/start/auth/server`,
rather than taking a user id from the controller.

It is the one layer that may be **omitted and bypassed** while the layers
below it remain, when a module reads from a single source and makes no
decision about the result. Introduce it the moment a second source or a real
decision appears; needing to know who is asking is one.

### Repository

`server/repository.ts`. The module's database queries, including the column
projection: it selects only what is rendered, so a result never carries
fields the client had no business receiving. Every query goes through
`runQuery` from `@fransek/start/db/server`, which turns a driver failure into an
`AppError`. It holds no business rules: returning nothing is a fact, not yet a
not-found. The tables come from `src/db/schema.ts`.

### Gateway

`server/gateway.ts`. The repository's counterpart for anything outside the
app: an HTTP API, a third-party SDK, a queue. It owns the call, the
credentials and the request shape, and translates the foreign error into an
`AppError` and the foreign payload into the module's own types.

## Cross-cutting concerns

### Errors

Every layer returns a `Result` (`evercatch`), and its error half is always an
`AppError`. The error is created where the failure originates (the repository
for a query, the gateway for a third-party call, the API client for a
request) and layers above propagate it unchanged unless they have something
to add. Its type sets the HTTP status, the default message and whether it is
reported; only its public view crosses the network, and it is rebuilt on the
other side.

### Testing

Tests are colocated with what they test as `<file>.test.ts`, and each targets
a single layer with the layer it calls mocked. Where a layer's contract
includes a detail its callers depend on, the test asserts it: that a
repository selects only the columns the view renders, that a service reports
a missing row as not-found rather than as a failure.

## Adding or removing a module

The `start-module` skill has the steps, with a worked example of every layer.
