// @vitest-environment happy-dom
import type * as ReactRouter from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { headerStore } from "../lib/store";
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

describe("ThemeToggle", () => {
  it("presses the stored mode once mounted", async () => {
    localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);

    expect(
      await screen.findByRole("button", { name: "Dark", pressed: true }),
    ).toBeTruthy();
  });

  it("applies and stores the mode the visitor picks", () => {
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Light" }));

    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(
      screen.getByRole("button", { name: "Light", pressed: true }),
    ).toBeTruthy();
  });
});
