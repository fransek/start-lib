import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { LinkEmail } from "./link-email";

const email = LinkEmail({
  lang: "en",
  preview: "Preview",
  intro: "Intro",
  action: { label: "Go", href: "https://app.example.com" },
  footer: "Footer",
});

describe("LinkEmail", () => {
  // Email clients drop custom properties and most do not know oklch, so a
  // theme token that fails to resolve leaves its element unstyled in the inbox.
  it("resolves every theme token to a plain colour", async () => {
    const html = await render(email);

    expect(html).not.toContain("var(");
    expect(html).not.toContain("oklch");
    expect(html).toMatch(/<a [^>]*background-color:rgb\(/);
  });
});
