import type { SerializedSessionUser } from "@fransek/start/auth/session";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Card } from "@fransek/ui/card";
import { mergeProps } from "@fransek/ui/utils";
import { useAccountTranslations } from "./lib/translations";

export interface AccountProps extends ModuleProps<"div"> {
  /** The signed-in user, from the page's `requireSignedIn`. */
  user: SerializedSessionUser;
}

/**
 * The signed-in user's details, on a page only they can open. A starting
 * point for a profile or settings page.
 */
function Account({ user, ...props }: AccountProps) {
  const t = useAccountTranslations();

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-sm" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header className="flex flex-col gap-1">
          <Card.Title render={<h1 />} className="heading-lg">
            {t.title}
          </Card.Title>
          <Card.Description>{t.description}</Card.Description>
        </Card.Header>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 body-sm">
          <dt className="text-muted-fg">{t.name}</dt>
          <dd className="truncate">{user.name}</dd>
          <dt className="text-muted-fg">{t.email}</dt>
          <dd className="truncate">{user.email}</dd>
        </dl>
      </Card.Content>
    </Card>
  );
}

export default createModule(Account);
