// @vitest-environment happy-dom
import type * as ReactRouter from "@tanstack/react-router";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translations } from "../app/translations";
import { AppError } from "../error/error";
import { DEFAULT_LOCALE } from "../i18n/config";
import { ToastProvider, toast } from "./toast";

// The error reference is localized, and `useLocale` reads the route params.
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouter>()),
  useParams: () => ({ locale: DEFAULT_LOCALE }),
}));

const t = translations[DEFAULT_LOCALE].shell;

afterEach(() => {
  act(() => toast.close());
  cleanup();
  vi.unstubAllGlobals();
});

describe("toast", () => {
  it("shows a toast raised from outside React", async () => {
    render(<ToastProvider />);

    act(() => void toast.success("Settings saved"));

    expect(await screen.findByText("Settings saved")).toBeTruthy();
  });

  // A high-priority toast is rendered twice, the second copy in an alert for
  // screen readers, so each text is looked for with `*AllByText`.
  it("shows an error as the boundary would: title, message and id", async () => {
    render(<ToastProvider />);
    const error = new AppError("Kaput", AppError.Type.DATABASE, {
      displayMessage: "Could not delete the post",
      id: "error-1",
    });

    act(() => void toast.error(error));

    expect(await screen.findAllByText(t.errorTitle)).not.toEqual([]);
    expect(screen.getAllByText("Could not delete the post")).not.toEqual([]);
    expect(screen.getAllByText(t.errorId("error-1"))).not.toEqual([]);
  });

  it("prefers the request id, which correlates the whole request", async () => {
    render(<ToastProvider />);
    const error = new AppError("Kaput", AppError.Type.DATABASE, {
      id: "error-1",
      requestId: "request-1",
    });

    act(() => void toast.error(error));

    expect(await screen.findAllByText(t.requestId("request-1"))).not.toEqual(
      [],
    );
  });
});

describe("toast.error's copy button", () => {
  it("copies the id it shows and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<ToastProvider />);
    const error = new AppError("Kaput", AppError.Type.DATABASE, {
      id: "error-1",
      requestId: "request-1",
    });

    act(() => void toast.error(error));
    const [button] = await screen.findAllByRole("button", { name: t.copyId });
    act(() => button.click());

    expect(
      await screen.findAllByRole("button", { name: t.idCopied }),
    ).not.toEqual([]);
    expect(writeText).toHaveBeenCalledWith("request-1");
  });
});
