import {
  Body,
  Button,
  Container,
  Head,
  Html,
  pixelBasedPreset,
  Preview,
  Tailwind,
  Text,
} from "react-email";
import type { LinkEmailProps } from "./link-email";
import { emailTheme } from "./theme";

/**
 * The package's own `LinkEmail`. Styled with Tailwind classes, which
 * `<Tailwind>` inlines at render time, since most email clients drop
 * stylesheets.
 */
export function DefaultLinkEmail({
  lang,
  preview,
  intro,
  action,
  footer,
}: LinkEmailProps) {
  return (
    <Html lang={lang}>
      {/* Pixels rather than rem: several email clients ignore rem units. */}
      <Tailwind config={{ presets: [pixelBasedPreset] }} theme={emailTheme}>
        <Head />
        <Preview>{preview}</Preview>
        <Body className="bg-background text-foreground font-sans">
          <Container className="border-border bg-card mx-auto my-8 max-w-[480px] rounded-[8px] border border-solid p-8">
            <Text className="text-base leading-6">{intro}</Text>
            <Button
              href={action.href}
              className="bg-primary text-on-primary rounded-[6px] px-5 py-3 font-semibold"
            >
              {action.label}
            </Button>
            <Text className="text-muted-fg mt-6 text-sm">{footer}</Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
