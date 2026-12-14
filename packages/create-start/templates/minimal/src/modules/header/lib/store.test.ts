import {
  applyThemeMode,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { headerStore, loadThemeMode, setThemeMode } from "./store";

// The layer below the store: the document and localStorage.
vi.mock("@fransek/start/theme", () => ({
  applyThemeMode: vi.fn(),
  readStoredThemeMode: vi.fn(),
  writeStoredThemeMode: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

// Global, so a mode left in it would reach the next test.
afterEach(() => headerStore.reset());

describe("theme mode", () => {
  it("is unknown until loaded", () => {
    expect(headerStore.get().themeMode).toBeNull();
  });

  it("loads and applies the stored mode", () => {
    vi.mocked(readStoredThemeMode).mockReturnValue("dark");

    loadThemeMode();

    expect(applyThemeMode).toHaveBeenCalledWith("dark");
    expect(headerStore.get().themeMode).toBe("dark");
  });

  it("applies, stores and holds a chosen mode", () => {
    setThemeMode("light");

    expect(applyThemeMode).toHaveBeenCalledWith("light");
    expect(writeStoredThemeMode).toHaveBeenCalledWith("light");
    expect(headerStore.get().themeMode).toBe("light");
  });
});
