// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import config from "../app/config";
import {
  applyThemeMode,
  followSystemTheme,
  readStoredThemeMode,
  themeInitScript,
} from "./theme";

const themeColors = () =>
  [
    ...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'),
  ].map((meta) => meta.content);

const systemPrefersDark = (dark: boolean) => {
  const media = {
    matches: dark,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.spyOn(window, "matchMedia").mockReturnValue(
    media as unknown as MediaQueryList,
  );
  return media;
};

const root = document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  root.removeAttribute("class");
  root.removeAttribute("data-theme");
});

describe("readStoredThemeMode", () => {
  it("falls back to the configured default", () => {
    expect(readStoredThemeMode()).toBe(config.theme.defaultMode);
  });

  it("returns a stored choice", () => {
    window.localStorage.setItem("theme", "dark");
    expect(readStoredThemeMode()).toBe("dark");
  });

  it("ignores a stored value that is not a mode", () => {
    window.localStorage.setItem("theme", "sepia");
    expect(readStoredThemeMode()).toBe(config.theme.defaultMode);
  });
});

describe("applyThemeMode", () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="${config.theme.browserColor.light}">
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${config.theme.browserColor.dark}">
    `;
  });

  afterEach(() => {
    document.head.innerHTML = "";
  });

  it("sets the class, data-theme and color-scheme for a picked mode", () => {
    systemPrefersDark(false);
    applyThemeMode("dark");
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.dataset.theme).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");
  });

  it("points both theme colours at a picked scheme", () => {
    systemPrefersDark(true);
    applyThemeMode("light");
    expect(themeColors()).toEqual([
      config.theme.browserColor.light,
      config.theme.browserColor.light,
    ]);
  });

  it("follows the system under auto", () => {
    systemPrefersDark(true);
    applyThemeMode("auto");
    expect(themeColors()).toEqual([
      config.theme.browserColor.dark,
      config.theme.browserColor.dark,
    ]);
  });
});

describe("followSystemTheme", () => {
  it("reapplies auto when the system's scheme changes, until unsubscribed", () => {
    const media = systemPrefersDark(false);
    const unsubscribe = followSystemTheme();
    const [[, onChange]] = media.addEventListener.mock.calls;

    media.matches = true;
    onChange();
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.dataset.theme).toBeUndefined();

    unsubscribe();
    expect(media.removeEventListener).toHaveBeenCalledWith("change", onChange);
  });
});

describe("themeInitScript", () => {
  const run = () => new Function(themeInitScript)();

  it("applies the stored mode", () => {
    systemPrefersDark(false);
    window.localStorage.setItem("theme", "dark");
    run();
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.dataset.theme).toBe("dark");
  });

  it("agrees with applyThemeMode when nothing is stored", () => {
    systemPrefersDark(true);
    run();
    const fromScript = root.className;
    root.removeAttribute("class");
    applyThemeMode(readStoredThemeMode());
    expect(root.className).toBe(fromScript);
  });
});
