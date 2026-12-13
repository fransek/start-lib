import { Button } from "@fransek/ui/button";
import { useEffect, useState } from "react";
import { translations } from "../app/translations";
import { useTranslation } from "../i18n/hooks";
import type { ErrorReferenceProps } from "./error-reference";

/**
 * The package's own `ErrorReference`: the request id, or the error's own, with
 * a button that copies it.
 */
export function DefaultErrorReference({ error }: ErrorReferenceProps) {
  const t = useTranslation(translations).shell;

  // The request id correlates the whole request, so it is the more useful of
  // the two — but only a failure that came from a server carries one. A
  // client-side error falls back to its own id.
  const id = error.requestId ?? error.id;

  return (
    <>
      <span className="block">
        {error.requestId ? t.requestId(id) : t.errorId(id)}
      </span>
      <CopyButton value={id} label={t.copyId} copiedLabel={t.idCopied} />
    </>
  );
}

const COPIED_FOR_MS = 2000;

function CopyButton({
  value,
  label,
  copiedLabel,
}: {
  value: string;
  label: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timeout);
  }, [copied]);

  return (
    <Button
      size="sm"
      variant="ghost"
      compact
      // Inline, so the surrounding text alignment places it: left in a toast,
      // centred on the error card.
      className="text-muted-fg hover:text-foreground -mx-1.5 mt-1 inline-flex gap-1"
      data-copied={copied ? "" : undefined}
      onClick={() => {
        // `clipboard` is missing outside a secure context and `writeText` can
        // be refused; the id stays on screen either way, so a failure only
        // means not claiming it was copied.
        Promise.resolve()
          .then(() => navigator.clipboard.writeText(value))
          .then(
            () => setCopied(true),
            () => {},
          );
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? copiedLabel : label}
    </Button>
  );
}

// Drawn inline rather than from lucide-react, which is only a peer of
// @fransek/ui and would become one of this package too.
const iconProps = {
  "aria-hidden": true,
  className: "size-3",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function CopyIcon() {
  return (
    <svg {...iconProps}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...iconProps}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
