import { afterEach, beforeEach, vi } from "vitest";
import { captureAppError } from "./src/analytics/utils";
import { DEFAULT_LOCALE } from "./src/i18n/config";
import type * as resolveModule from "./src/i18n/resolve";
import { resolveLocale } from "./src/i18n/resolve";

// Anything that can fail pulls in two modules transitively, and mocking them
// here keeps every other test free of boilerplate; a test *of* either opts out
// with `vi.importActual`, as `src/lib/i18n/resolve.test.ts` does.

// `AppError` reports itself from its constructor, which needs the SDK, a key
// and the network.
vi.mock("./src/analytics/utils", () => ({
  captureAppError: vi.fn(),
  identifyUser: vi.fn(),
  resetIdentity: vi.fn(),
}));

// Pinned so a test can switch the active locale without building a request
// context; `localeFromRequest`, which needs neither, stays real.
vi.mock("./src/i18n/resolve", async (importOriginal) => {
  // Imported here: `vi.mock` is hoisted above the file's own imports.
  const { DEFAULT_LOCALE: locale } = await import("./src/i18n/config");
  return {
    ...(await importOriginal<typeof resolveModule>()),
    resolveLocale: vi.fn(() => locale),
  };
});

beforeEach(() => {
  vi.mocked(captureAppError).mockClear();
  vi.mocked(resolveLocale).mockReturnValue(DEFAULT_LOCALE);

  // Silence `AppError`'s own logging, but keep the calls inspectable so tests
  // can assert which console method was used.
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});
