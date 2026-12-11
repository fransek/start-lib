import type { LoaderData } from "@fransek/start/api";
import { useData } from "@fransek/start/api";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Alert } from "@fransek/ui/alert";
import { Button } from "@fransek/ui/button";
import { Input } from "@fransek/ui/input";
import { mergeProps } from "@fransek/ui/utils";
import type { SubmitEvent } from "react";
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
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string>();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = greetingQuerySchema.shape.name.safeParse(name);
    if (!parsed.success) {
      return setNameError(parsed.error.issues[0]?.message);
    }
    setNameError(undefined);
    onGreet(parsed.data);
  }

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
        <p className="body text-body max-w-xl text-balance">{t.description}</p>
      )}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col items-center gap-3"
      >
        <Input
          aria-label={t.nameLabel}
          placeholder={t.namePlaceholder}
          value={name}
          onValueChange={setName}
          maxLength={MAX_NAME_LENGTH}
          errorMessage={nameError}
          invalid={!!nameError}
          fieldProps={{ className: "w-full text-left" }}
          rightSlot={
            <Button type="submit" className="whitespace-nowrap">
              {t.greet}
            </Button>
          }
        />
        <Button
          variant="link"
          size="sm"
          onClick={() => onGreet("error")}
          className="text-muted-fg"
        >
          {t.tryError}
        </Button>
      </form>
    </section>
  );
}

export default createModule(Greeting, { loader: client.getGreeting });
