import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { mergeProps } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import { useVerifyEmailTranslations } from "./lib/translations";

export interface VerifyEmailProps extends ModuleProps<"div"> {
  /** Set when Better Auth rejected the link; it verifies before redirecting. */
  failed?: boolean;
}

/**
 * Where an email verification link lands. Better Auth has already verified the
 * address, and signed the user in, by the time this renders; all that is left
 * is to say how it went.
 */
function VerifyEmail({ failed, ...props }: VerifyEmailProps) {
  const t = useVerifyEmailTranslations();
  const locale = useLocale();

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-sm" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header className="flex flex-col gap-1">
          <Card.Title render={<h1 />} className="heading-lg">
            {failed ? t.failedTitle : t.verifiedTitle}
          </Card.Title>
          <Card.Description>
            {failed ? t.failedDescription : t.verifiedDescription}
          </Card.Description>
        </Card.Header>
        {failed ? (
          <Link
            to="/$locale/sign-in"
            params={{ locale }}
            className={buttonStyles({ variant: "outline" })}
          >
            {t.toSignIn}
          </Link>
        ) : (
          <Link to="/$locale" params={{ locale }} className={buttonStyles({})}>
            {t.continue}
          </Link>
        )}
      </Card.Content>
    </Card>
  );
}

export default createModule(VerifyEmail);
