import type { LoaderData } from "@fransek/start/api";
import { useDataOrThrow } from "@fransek/start/api";
import { useSession } from "@fransek/start/auth";
import type { AppError } from "@fransek/start/error";
import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { toast } from "@fransek/start/toast";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Checkbox } from "@fransek/ui/checkbox";
import { EmptyState } from "@fransek/ui/empty-state";
import { Input } from "@fransek/ui/input";
import { cn, mergeProps } from "@fransek/ui/utils";
import { Link, useRouter } from "@tanstack/react-router";
import type { Result } from "evercatch";
import { ListTodo, Trash2 } from "lucide-react";
import type { SubmitEvent } from "react";
import { useState } from "react";
import client from "./lib/client";
import { useTodosTranslations } from "./lib/translations";
import { createTodoSchema, MAX_TODO_LENGTH } from "./server/schemas";

export interface TodosProps extends ModuleProps<"div"> {
  data: LoaderData<typeof client.getTodos>;
}

function Todos({ data, ...props }: TodosProps) {
  const t = useTodosTranslations();
  const locale = useLocale();
  const user = useSession();
  const router = useRouter();
  const todos = useDataOrThrow(data);
  const [title, setTitle] = useState("");
  const [inputError, setInputError] = useState<string>();
  const [pending, setPending] = useState(false);
  const remaining = todos.filter((todo) => !todo.completed).length;

  // The session rather than the list: an empty list is also a new account, and
  // after a sign-out the old todos are on screen until the route has reloaded.
  if (!user) {
    return (
      <section
        {...mergeProps(props, {
          className: "flex w-full flex-col items-center gap-6 text-center",
        })}
      >
        <p className="eyebrow text-primary-fg">{t.heroEyebrow}</p>
        <h1 className="heading-2xl max-w-3xl text-5xl tracking-tight text-balance sm:text-6xl">
          {t.heroTitle}
        </h1>
        <p className="body text-body max-w-xl text-balance">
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

  /** Runs a write, then reloads the route so the list shows what was saved. */
  async function mutate(request: Promise<Result<unknown, AppError>>) {
    setPending(true);
    const [error] = await request;
    if (error) {
      setPending(false);
      // Inline for a field the server rejected, a toast for anything else.
      const fieldError = error.getValidationErrorByPath("title");
      if (fieldError) setInputError(fieldError);
      else toast.error(error);
      return false;
    }
    await router.invalidate();
    setPending(false);
    return true;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createTodoSchema.shape.title.safeParse(title);
    if (!parsed.success) {
      return setInputError(parsed.error.issues[0]?.message);
    }
    setInputError(undefined);
    if (await mutate(client.createTodo(parsed.data))) setTitle("");
  }

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-xl" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header>
          <Card.Title render={<h1 />} className="heading-lg">
            {t.title}
          </Card.Title>
          <Card.Description>{t.description}</Card.Description>
        </Card.Header>
        <form noValidate onSubmit={(event) => void handleSubmit(event)}>
          <Input
            aria-label={t.inputLabel}
            placeholder={t.inputPlaceholder}
            value={title}
            onValueChange={setTitle}
            maxLength={MAX_TODO_LENGTH}
            errorMessage={inputError}
            invalid={!!inputError}
            fieldProps={{ className: "w-full" }}
            rightSlot={
              <Button type="submit" disabled={pending}>
                {t.addButton}
              </Button>
            }
          />
        </form>
        {todos.length > 0 ? (
          <div className="flex flex-col gap-3">
            <ul className="-mx-2 flex flex-col">
              {todos.map((todo) => (
                <li
                  key={todo.id}
                  className="hover:bg-hover flex items-center gap-3 rounded-md px-2 py-1"
                >
                  <Checkbox
                    aria-label={t.toggleLabel(todo.title)}
                    checked={todo.completed}
                    disabled={pending}
                    onCheckedChange={(completed) =>
                      void mutate(client.updateTodo(todo.id, completed))
                    }
                  />
                  <p
                    className={cn(
                      "body-sm flex-1 wrap-anywhere",
                      todo.completed && "text-muted-fg line-through",
                    )}
                  >
                    {todo.title}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.deleteButton(todo.title)}
                    disabled={pending}
                    onClick={() => void mutate(client.deleteTodo(todo.id))}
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

export default createModule(Todos, { loader: client.getTodos });
