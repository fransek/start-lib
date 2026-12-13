import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Card } from "@fransek/ui/card";
import { mergeProps } from "@fransek/ui/utils";
import { Blocks, FileCode, Network } from "lucide-react";
import { useGettingStartedTranslations } from "./lib/translations";

const ICONS = [Blocks, Network, FileCode];

/** A module with no data of its own: it stops at the view and its strings. */
function GettingStarted(props: ModuleProps<"section">) {
  const t = useGettingStartedTranslations();

  return (
    <section
      {...mergeProps(props, { className: "flex w-full flex-col gap-4" })}
    >
      <h2 className="text-center heading-sm text-secondary-fg">{t.title}</h2>
      <ol className="grid gap-4 sm:grid-cols-3">
        {t.steps.map((step, index) => {
          const Icon = ICONS[index] ?? Blocks;
          return (
            <Card key={step.path} render={<li />}>
              <Card.Content>
                <Card.Header>
                  <span className="mb-2 grid size-9 place-items-center rounded-md bg-primary-subtle text-on-primary-subtle">
                    <Icon className="size-5" />
                  </span>
                  <Card.Title render={<h3 />}>{step.title}</Card.Title>
                </Card.Header>
                <Card.Body className="flex flex-col gap-3">
                  <Card.Description>{step.description}</Card.Description>
                  <code className="w-fit rounded bg-hover px-1.5 py-0.5 text-xs">
                    {step.path}
                  </code>
                </Card.Body>
              </Card.Content>
            </Card>
          );
        })}
      </ol>
    </section>
  );
}

export default createModule(GettingStarted);
