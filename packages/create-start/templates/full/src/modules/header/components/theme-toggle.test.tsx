// @vitest-environment happy-dom
import type * as ReactRouter from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { headerStore } from "../lib/store";
import { useThemeMode } from "../lib/use-theme-mode";
import { ThemeToggle } from "./theme-toggle";

// Translations follow the `$locale` route param, and there is no router here.
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouter>()),
  useParams: () => ({}),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  headerStore.reset();
});

/** Two toggles on one mode, as the header's desktop and mobile menus are. */
function Toggles() {
  useThemeMode();
  return (
    <>
      <ThemeToggle />
      <ThemeToggle />
    </>
  );
}

describe("ThemeToggle", () => {
  it("presses the stored mode once mounted", async () => {
    localStorage.setItem("theme", "dark");
    render(<Toggles />);

    expect(
      await screen.findAllByRole("button", { name: "Dark", pressed: true }),
    ).toHaveLength(2);
  });

  it("applies and stores the mode the visitor picks, in both toggles", () => {
    render(<Toggles />);

    fireEvent.click(screen.getAllByRole("button", { name: "Light" })[0]);

    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(
      screen.getAllByRole("button", { name: "Light", pressed: true }),
    ).toHaveLength(2);
  });
});
