import { Field, Form, FormState } from "@fransek/form";
import { zodValidator } from "@fransek/form/zod";
import type { LoaderData } from "@fransek/start/api";
import { useDataOrThrow } from "@fransek/start/api";
import { useSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Checkbox } from "@fransek/ui/checkbox";
import { EmptyState } from "@fransek/ui/empty-state";
import { Input } from "@fransek/ui/input";
import { cn, mergeProps } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import { useStore } from "dharma-react/useStore";
import { ListTodo, Trash2 } from "lucide-react";
import { TODOS_TAG } from "./lib/cache";
import client from "./lib/client";
import { useTodosStore } from "./lib/store";
import { useTodosTranslations } from "./lib/translations";
import { createTodoSchema, MAX_TODO_LENGTH } from "./server/schemas";

export interface TodosProps extends ModuleProps<"div"> {
  data: LoaderData<typeof client.getTodos>;
}

function Todos({ data, ...props }: TodosProps) {
  const user = useSession();

  // The session rather than the list: an empty list is also a new account.
  // Checked before the list is read, which suspends: a signed-out visitor has
  // no todos to wait for, and would see a loading state where the hero goes.
  if (!user) return <Welcome {...props} />;
  return <TodoList data={data} {...props} />;
}

function Welcome(props: ModuleProps<"div">) {
  const t = useTodosTranslations();
  const locale = useLocale();

  return (
    <section
      {...mergeProps(props, {
        className: "flex w-full flex-col items-center gap-6 text-center",
      })}
    >
      <p className="eyebrow text-primary-fg">{t.heroEyebrow}</p>
      <h1 className="max-w-3xl heading-2xl text-5xl tracking-tight text-balance sm:text-6xl">
        {t.heroTitle}
      </h1>
      <p className="max-w-xl body text-balance text-body">
        {t.heroDescription}
      </p>
      <Link
        to="/$locale/sign-in"
        params={{ locale }}
        search={{ mode: "sign-up" }}
        className={buttonStyles({ size: "lg" })}
      >
        {t.signIn}
      </Link>
    </section>
  );
}

function TodoList({ data, ...props }: TodosProps) {
  const t = useTodosTranslations();
  const store = useTodosStore(useDataOrThrow(data));
  const { todos, input } = useStore(store);
  const remaining = todos.filter((todo) => !todo.completed).length;

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-xl" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header>
          <Card.Title render={<h1 />} className="heading-lg">
            {t.title}
          </Card.Title>
          <Card.Description>{t.description}</Card.Description>
        </Card.Header>
        <Form noValidate onSubmit={store.actions.createTodo}>
          <Field
            state={input}
            onChange={store.actions.setInput}
            // On submit only: an empty field is where everyone starts, and
            // flagging it after a clear would nag.
            validation={{
              onSubmit: zodValidator(createTodoSchema.shape.title),
            }}
          >
            {(field) => (
              <Input
                aria-label={t.inputLabel}
                placeholder={t.inputPlaceholder}
                value={field.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                ref={field.focusRef}
                maxLength={MAX_TODO_LENGTH}
                errorMessage={field.errorMessage}
                invalid={!!field.errorMessage}
                fieldProps={{ className: "w-full" }}
                rightSlot={
                  <FormState>
                    {({ isSubmitting }) => (
                      <Button type="submit" disabled={isSubmitting}>
                        {t.addButton}
                      </Button>
                    )}
                  </FormState>
                }
              />
            )}
          </Field>
        </Form>
        {todos.length > 0 ? (
          <div className="flex flex-col gap-3">
            <ul className="-mx-2 flex flex-col">
              {todos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex items-center gap-3 rounded-md px-2 py-1 hover:bg-hover"
                >
                  <Checkbox
                    aria-label={t.toggleLabel(todo.title)}
                    checked={todo.completed}
                    onCheckedChange={() => void store.actions.toggleTodo(todo)}
                  />
                  <p
                    className={cn(
                      "flex-1 body-sm wrap-anywhere",
                      todo.completed && "text-muted-fg line-through",
                    )}
                  >
                    {todo.title}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.deleteButton(todo.title)}
                    onClick={() => void store.actions.deleteTodo(todo)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
            <p className="body-sm text-muted-fg">{t.remaining(remaining)}</p>
          </div>
        ) : (
          <EmptyState size="sm">
            <EmptyState.Icon>
              <ListTodo />
            </EmptyState.Icon>
            <EmptyState.Title>{t.emptyTitle}</EmptyState.Title>
            <EmptyState.Description>
              {t.emptyDescription}
            </EmptyState.Description>
          </EmptyState>
        )}
      </Card.Content>
    </Card>
  );
}

export default createModule(Todos, {
  loader: client.getTodos,
  cache: {
    // Short, because another tab or device can change the list; this tab's
    // own writes drop it at once through the tag.
    maxAge: 60_000,
    tags: [TODOS_TAG],
  },
});
