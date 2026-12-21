# Modules

`@fransek/start/module`

A module is a self-contained piece of a page with its own data, pending state
and error state. `createModule` wraps a component in a shell (an error
boundary, a suspense boundary and a retry) and turns its API client function
into a loader a route can call. The area also has the boundary and fallback
components the package renders everywhere else.

## `createModule`

```tsx
// src/modules/todos/todos.tsx
import { useData } from "@fransek/start/api";
import { createModule, type ModuleProps } from "@fransek/start/module";
import { getTodos } from "./api";

type TodosProps = ModuleProps<"section", typeof getTodos>;

function Todos({ data, ...props }: TodosProps) {
  const [error, todos] = useData(data);
  if (error) return <p role="alert">{error.displayMessage}</p>;
  return <section {...props}>{/* … */}</section>;
}

export default createModule(Todos, { loader: getTodos });
```

```tsx
// src/routes/$locale/index.tsx
import Todos from "#/modules/todos/todos";

export const Route = createFileRoute("/$locale/")({
  // Not awaited: the module suspends on its own while the page renders.
  loader: () => ({ todos: Todos.loader() }),
  component: Home,
});

function Home() {
  const { todos } = Route.useLoaderData();
  return <Todos data={todos} />;
}
```

`createModule(Component, config?)` returns the wrapped component. Its config:

| Option          | What it does                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `loader`        | The module's API client function, resolving to a `Result`. Exposed as `Module.loader`.              |
| `cache`         | `{ maxAge, tags? }`: caches the loader in the browser per arguments. See [Caching](cache.md).       |
| `fallback`      | Shown while suspended. Default: [`Loading`](#loading). Exposed as `Module.fallback`.                |
| `errorFallback` | Shown when the module throws. A node, or a function of `{ error, reset }`. Default: the error card. |

`fallback` and `errorFallback` are also props of the wrapped component, so one
placement can override what the module chose.

`Module.loader(...args)` calls the loader and makes its result safe for the
router (`toLoaderResult`, see [API](api.md#loader-data)). A module created
without a loader has no `loader` property, so reaching for it is a type error.

The shell's retry reloads the route rather than calling the loader, because
only the route knows the arguments; the module suspends until the new data
arrives. When the route replaces `data` (a param changed, say) the boundary
clears a caught error by itself.

`useModuleContext()` returns `{ reloadModule }`, for a view inside the module
that offers a retry of its own. Outside a module it is a no-op.

### Rendering a module inside another

Modules do not import each other, so the page, which may import both, passes
the inner one in. The outer module takes a `ReactNode` prop, or `children`,
and decides only where it goes:

```tsx
// src/modules/todos/todos.tsx
type TodosProps = ModuleProps<"section", typeof getTodos> & {
  sidebar?: ReactNode;
};

// `sidebar` is taken out of `props`, which are spread onto the element.
function Todos({ data, sidebar, ...props }: TodosProps) {
  const todos = useDataOrThrow(data);
  return (
    <section {...props}>
      {/* … */}
      {sidebar}
    </section>
  );
}
```

```tsx
// src/routes/$locale/index.tsx
export const Route = createFileRoute("/$locale/")({
  loader: () => ({ todos: Todos.loader(), notes: Notes.loader() }),
  component: Home,
});

function Home() {
  const { todos, notes } = Route.useLoaderData();
  return <Todos data={todos} sidebar={<Notes data={notes} />} />;
}
```

The page starts both loaders, so they run in parallel. The inner module keeps
its own pending and error state: when it fails, the outer one stays. The
reverse does not hold. While the outer module is suspended or showing its
error, nothing inside it renders, so render the two side by side if the inner
one has to survive that.

When the outer module has to supply a value, such as the id of the row being
rendered, take a function instead:

```tsx
// In the outer module, with `renderNotes?: (todoId: number) => ReactNode`
<li key={todo.id}>
  {todo.title}
  {renderNotes?.(todo.id)}
</li>
```

```tsx
// In the page
<Todos
  data={todos}
  renderNotes={(todoId) => <Notes data={notes} todoId={todoId} />}
/>
```

Start the inner module's loader in the route here too, once for all the rows,
and let each instance pick out its own. A `Notes.loader(todoId)` call inside
the function would start a request on every render.

## Error boundaries

`ErrorBoundary` catches render errors below it and shows a fallback instead of
losing the page. Anything thrown is normalized to an `AppError`, reported once
under an id the user can quote.

```tsx
import { ErrorBoundary, Suspense } from "@fransek/start/module";

<ErrorBoundary resetKeys={[href]} reload={() => void router.invalidate()}>
  <Suspense>{children}</Suspense>
</ErrorBoundary>;
```

| Prop        | What it does                                                                                        |
| ----------- | --------------------------------------------------------------------------------------------------- |
| `fallback`  | A node, or a function of `{ error, reset }`. Default: `AppErrorComponent`.                          |
| `resetKeys` | A change here (shallow, by position) clears the error, so the fallback does not outlive navigation. |
| `reload`    | Called by the fallback's retry before clearing the error, for a failure that is part of the data.   |

`ErrorComponent` is the same card for the router's `defaultErrorComponent`.
Its retry re-runs the loaders before clearing the error:

`NotFound` is the router's `defaultNotFoundComponent`: a localized message
and a link home, for a path no route matches and a `notFound()` no route
handles. The server answers it with a 404 status.

```ts
// src/router.tsx
import { ErrorComponent } from "@fransek/start/module/error-component";
import Loading from "@fransek/start/module/loading";
import { NotFound } from "@fransek/start/module/not-found";

createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultErrorComponent: ErrorComponent,
  defaultNotFoundComponent: NotFound,
  defaultPendingComponent: Loading,
  defaultPendingMs: 300,
  defaultPendingMinMs: 400,
  // The module caches decide freshness, and a write invalidates them by tag.
  // A preloaded match the router held on to would outlive that invalidation.
  defaultPreloadStaleTime: 0,
});
```

## Loading

`Loading` is the localized spinner every pending state shows. `Suspense` is
React's `Suspense` with `Loading` as its default fallback.

## Swappable components

`Loading`, `AppErrorComponent`, `ErrorReference` and `NotFound` render the application's
replacement when it has one (see [Swapping components](app.md#swapping-components)),
and the package's own otherwise:

- `DefaultLoading(props: LoadingProps)`: the spinner.
- `DefaultAppErrorComponent({ error, onRetry })`: a card with the error's
  `displayMessage`, a retry button and the reference.
- `DefaultErrorReference({ error })`: a "Copy error reference ID" button that
  copies the request id of an error that came from a server, or the error's
  own id otherwise, and reads "Copied" for a moment once it has. The id is not
  shown; if copying fails, a dialog shows it to select and copy by hand.
- `DefaultNotFound(props: NotFoundProps)`: a heading, a message and a link
  to the home page in the current locale.

## Prop types

- `ModuleProps<TElement, TLoader?>`: what every module and component
  accepts: `className`, `data-testid`, `data-analyticsid` and `ref`. Given
  the module's loader (`typeof getTodos`), it also has the `data` prop,
  typed `LoaderData<TLoader>`.
- `ComponentProps<TElement>`: `ModuleProps` plus everything the element
  accepts, for a presentational component that stands in for one.
