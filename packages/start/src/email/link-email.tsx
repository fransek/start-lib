import type { ComponentType } from "react";
import swapped from "virtual:@fransek/start/components/LinkEmail";

export interface LinkEmailProps {
  lang: string;
  /** Shown after the subject in most inbox lists. */
  preview: string;
  intro: string;
  action: { label: string; href: string };
  /** The small print under the button. */
  footer: string;
}

const SwappedLinkEmail = swapped as ComponentType<LinkEmailProps>;

/**
 * The layout of an email whose point is one link — a paragraph saying why, a
 * button, and small print — as the auth emails send it. The package's
 * (`DefaultLinkEmail`) unless the application swaps it through the Vite
 * plugin's `components.LinkEmail`.
 */
export function LinkEmail(props: LinkEmailProps) {
  return <SwappedLinkEmail {...props} />;
}
