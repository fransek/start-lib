import { components } from "../app/components";
import { DefaultLinkEmail } from "./default-link-email";

export interface LinkEmailProps {
  lang: string;
  /** Shown after the subject in most inbox lists. */
  preview: string;
  intro: string;
  action: { label: string; href: string };
  /** The small print under the button. */
  footer: string;
}

/**
 * The layout of an email whose point is one link — a paragraph saying why, a
 * button, and small print — as the auth emails send it. The package's
 * (`DefaultLinkEmail`) unless the application replaces it in `src/start.components.tsx`.
 */
export function LinkEmail(props: LinkEmailProps) {
  // Read at render rather than at import, so the application's file may
  // import from a barrel that leads back here.
  const Component = components.LinkEmail ?? DefaultLinkEmail;
  return <Component {...props} />;
}
