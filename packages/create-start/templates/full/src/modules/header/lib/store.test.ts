import { signOut as requestSignOut } from "@fransek/start/auth";
import { AppError } from "@fransek/start/error";
import {
  applyThemeMode,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import { Result } from "evercatch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { headerStore, loadThemeMode, setThemeMode, signOut } from "./store";

// The layers below the store: the auth client, and the document and
// localStorage.
vi.mock("@fransek/start/auth", () => ({ signOut: vi.fn() }));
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

type SignOutResult = Awaited<ReturnType<typeof requestSignOut>>;

const signedOut: SignOutResult = Result.ok({
  success: true,
  url: undefined,
  redirect: undefined,
});

describe("signOut", () => {
  it("is pending while the request is in flight", async () => {
    let resolve!: (result: SignOutResult) => void;
    vi.mocked(requestSignOut).mockReturnValue(
      new Promise((res) => {
        resolve = res;
      }),
    );

    const signingOut = signOut();
    expect(headerStore.get().signingOut).toBe(true);

    resolve(signedOut);
    expect(await signingOut).toBeNull();
    expect(headerStore.get().signingOut).toBe(false);
  });

  it("resolves to the failure", async () => {
    const failure = new AppError("Request failed", AppError.Type.NETWORK);
    vi.mocked(requestSignOut).mockResolvedValue(Result.err(failure));

    expect(await signOut()).toBe(failure);
    expect(headerStore.get().signingOut).toBe(false);
  });
});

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
