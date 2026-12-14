import { render } from "@react-email/render";
import { Result, ResultAsync } from "evercatch";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { serverEnv } from "../env/server";
import { AppError } from "../error/error";

export type EmailMessage = {
  to: string;
  subject: string;
  /**
   * The body, as a React Email element. A plain-text version is rendered from
   * it and sent alongside, for clients that do not show HTML.
   */
  react: ReactElement;
};

type Transport = (
  message: EmailMessage,
) => Promise<Result<void | null, AppError>>;

const description = "Sending email";

const production = serverEnv.NODE_ENV === "production";

const plainText = (message: EmailMessage) =>
  ResultAsync.from(render(message.react, { plainText: true }), (e) =>
    AppError.from(e, AppError.Type.TECHNICAL, {
      description: "Rendering plain text email",
    }),
  );

function resendTransport(apiKey: string, from: string): Transport {
  const resend = new Resend(apiKey);
  return async (message) => {
    const [plainTextError, text] = await plainText(message);
    if (plainTextError) return Result.err(plainTextError);

    const [requestError, res] = await ResultAsync.from(
      resend.emails.send({
        from,
        to: message.to,
        subject: message.subject,
        react: message.react,
        text,
      }),
      (e) =>
        AppError.from(e, AppError.Type.NETWORK, {
          description,
          // NETWORK defaults to WARNING for the visitor's own connection; the
          // server failing to reach Resend means a mail went unsent.
          severity: AppError.Severity.ERROR,
        }),
    );
    if (requestError) return Result.err(requestError);

    // The SDK reports a refusal in its resolved value rather than by throwing.
    if (res.error) {
      return Result.err(
        new AppError(res.error.message, AppError.Type.EXTERNAL, {
          description,
          // The recipient is left out: an address is personal data, and the
          // error's name says what went wrong.
          context: { name: res.error.name },
        }),
      );
    }
    return Result.ok();
  };
}

// Lets `pnpm dev` and the end-to-end suite run every email flow with no
// provider: the link a user would click is in the server's output.
const consoleTransport: Transport = async (message) => {
  const [plainTextError, text] = await plainText(message);
  if (plainTextError) return Result.err(plainTextError);

  console.info(
    [
      `Email to ${message.to}: ${message.subject}`,
      text,
      "(Not sent: set RESEND_API_KEY and EMAIL_FROM to send email.)",
    ].join("\n\n"),
  );
  return Result.ok();
};

// Production with no provider has nowhere to send to, and printing a password
// reset link to the deployment's logs would hand it to anyone who reads them.
const unconfigured: Transport = async () =>
  Result.err(
    new AppError("Email is not configured", AppError.Type.TECHNICAL, {
      description,
    }),
  );

function selectTransport(): Transport {
  if (serverEnv.RESEND_API_KEY && serverEnv.EMAIL_FROM) {
    return resendTransport(serverEnv.RESEND_API_KEY, serverEnv.EMAIL_FROM);
  }
  return production ? unconfigured : consoleTransport;
}

/**
 * Whether email reaches anyone's inbox. False with the console transport too,
 * so whatever depends on a user receiving mail — requiring verification before
 * sign-in — stays off where nobody can.
 */
export const isEmailDelivered = Boolean(
  serverEnv.RESEND_API_KEY && serverEnv.EMAIL_FROM,
);

/**
 * Whether `sendEmail` goes anywhere at all: to a provider, or to the console
 * outside production. A feature whose only path is an email — a password reset
 * — should be offered only when this is true.
 */
export const canSendEmail = isEmailDelivered || !production;

const transport = selectTransport();

/**
 * Sends one email through whichever provider is configured: the Resend SDK when
 * `RESEND_API_KEY` and `EMAIL_FROM` are set, the console outside production
 * when they are not. Server-only. Swapping the provider means writing another
 * transport here; callers do not change.
 */
export function sendEmail(message: EmailMessage) {
  return transport(message);
}
