import { createFieldState, Field, Form } from "@fransek/form";
import { zodValidator } from "@fransek/form/zod";
import type { LoaderData } from "@fransek/start/api";
import { useData } from "@fransek/start/api";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Alert } from "@fransek/ui/alert";
import { Button } from "@fransek/ui/button";
import { Input } from "@fransek/ui/input";
import { mergeProps } from "@fransek/ui/utils";
import { useState } from "react";
import client from "./lib/client";
import { useGreetingTranslations } from "./lib/translations";
import { greetingQuerySchema, MAX_NAME_LENGTH } from "./server/schemas";

export interface GreetingProps extends ModuleProps<"section"> {
  data: LoaderData<typeof client.getGreeting>;
  /** Asks for a greeting for another name; the page owns the URL it lives in. */
  onGreet: (name: string) => void;
}

function Greeting({ data, onGreet, ...props }: GreetingProps) {
  const t = useGreetingTranslations();
  // Handled here rather than thrown: "error" is a name a visitor asks for, and
  // the form should stay on screen to ask for another.
  const [error, greeting] = useData(data);
  // Component state, not a store: nothing outside this form reads it.
  const [name, setName] = useState(createFieldState(""));

  return (
    <section
      {...mergeProps(props, {
        className: "flex w-full flex-col items-center gap-6 text-center",
      })}
    >
      <p className="eyebrow text-primary-fg">{t.eyebrow}</p>
      <h1 className="heading-2xl text-5xl tracking-tight text-balance sm:text-6xl">
        {error ? t.failedTitle : greeting.greeting}
      </h1>
      {error ? (
        <Alert variant="danger" role="alert" className="max-w-md text-left">
          <Alert.Description>{error.displayMessage}</Alert.Description>
        </Alert>
      ) : (
        <p className="max-w-xl body text-balance text-body">{t.description}</p>
      )}
      <Form
        noValidate
        onSubmit={() => onGreet(name.value.trim())}
        className="flex w-full max-w-md flex-col items-center gap-3"
      >
        <Field
          state={name}
          onChange={setName}
          validation={{
            onSubmit: zodValidator(greetingQuerySchema.shape.name),
          }}
        >
          {(field) => (
            <Input
              aria-label={t.nameLabel}
              placeholder={t.namePlaceholder}
              value={field.value}
              onValueChange={field.handleChange}
              onBlur={field.handleBlur}
              ref={field.focusRef}
              maxLength={MAX_NAME_LENGTH}
              errorMessage={field.errorMessage}
              invalid={!!field.errorMessage}
              fieldProps={{ className: "w-full text-left" }}
              rightSlot={
                <Button type="submit" className="whitespace-nowrap">
                  {t.greet}
                </Button>
              }
            />
          )}
        </Field>
        <Button variant="link" size="sm" onClick={() => onGreet("error")}>
          {t.tryError}
        </Button>
      </Form>
    </section>
  );
}

export default createModule(Greeting, {
  loader: client.getGreeting,
  // A name's greeting never changes, so greeting someone again, or going back
  // to them, shows it at once. The failure the "error" name asks for is not
  // kept: a loader's failures never are.
  cache: { maxAge: Infinity },
});
