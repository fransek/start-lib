import { Button } from "@fransek/ui/button";
import { Dialog } from "@fransek/ui/dialog";
import { useEffect, useState } from "react";
import { translations } from "../app/translations";
import { useTranslation } from "../i18n/hooks";
import type { ErrorReferenceProps } from "./error-reference";

/**
 * The package's own `ErrorReference`: a button that copies the request id, or
 * the error's own. The id itself is not shown — text in a toast cannot be
 * selected — unless copying fails, when a dialog shows it to copy by hand.
 */
export function DefaultErrorReference({
  error,
  onKeepOpenChange,
}: ErrorReferenceProps) {
  const t = useTranslation(translations).shell;

  // The request id correlates the whole request, so it is the more useful of
  // the two — but only a failure that came from a server carries one. A
  // client-side error falls back to its own id.
  const id = error.requestId ?? error.id;

  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  // In a toast the dialog is part of the toast's tree, and would close with it
  // if the toast timed out while it was open.
  const showCopyFailed = (open: boolean) => {
    setCopyFailed(open);
    onKeepOpenChange?.(open);
  };

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timeout);
  }, [copied]);

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        // Inline, so the surrounding text alignment places it: left in a toast,
        // centred on the error card.
        className="text-muted-fg hover:text-foreground"
        data-copied={copied ? "" : undefined}
        onClick={() => {
          // `clipboard` is missing outside a secure context and `writeText` can
          // be refused; either way the id is shown for the user to copy.
          Promise.resolve()
            .then(() => navigator.clipboard.writeText(id))
            .then(
              () => setCopied(true),
              () => showCopyFailed(true),
            );
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? t.idCopied : t.copyId}
      </Button>
      <Dialog open={copyFailed} onOpenChange={showCopyFailed}>
        <Dialog.Title>{t.copyFailedTitle}</Dialog.Title>
        <Dialog.Description>{t.copyFailedMessage}</Dialog.Description>
        {/* One click selects the whole id, ready to copy. */}
        <code className="bg-field mt-4 block rounded-lg border px-3 py-2 text-sm break-all select-all">
          {id}
        </code>
      </Dialog>
    </>
  );
}

const COPIED_FOR_MS = 5000;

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
