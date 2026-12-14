import { beforeEach, describe, expect, it, vi } from "vitest";
import { captureAppError } from "../analytics/utils";
import { translations } from "../app/translations";
import { LOCALES } from "../i18n/config";
import { resolveLocale } from "../i18n/resolve";
import { OTHER_LOCALE } from "../i18n/testing";
import { AppError } from "./error";
import type { ErrorResponse } from "./types";

describe("AppError", () => {
  describe("construction", () => {
    it("defaults severity to ERROR and generates an id", () => {
      const error = new AppError("Query failed", AppError.Type.DATABASE);

      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe("AppError");
      expect(error.message).toBe("Query failed");
      expect(error.type).toBe(AppError.Type.DATABASE);
      expect(error.severity).toBe(AppError.Severity.ERROR);
      expect(error.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it.each([
      [AppError.Type.NOT_FOUND, AppError.Severity.WARNING],
      [AppError.Type.FORBIDDEN, AppError.Severity.WARNING],
      [AppError.Type.NETWORK, AppError.Severity.WARNING],
      [AppError.Type.CONFLICT, AppError.Severity.WARNING],
      [AppError.Type.CLIENT, AppError.Severity.ERROR],
      [AppError.Type.UNAVAILABLE, AppError.Severity.ERROR],
      [AppError.Type.TIMEOUT, AppError.Severity.ERROR],
    ] as const)("defaults a %s error to %s", (type, severity) => {
      expect(new AppError("x", type).severity).toBe(severity);
    });

    it("lets the call site override the type's severity", () => {
      const error = new AppError("x", AppError.Type.NOT_FOUND, {
        severity: AppError.Severity.CRITICAL,
      });

      expect(error.severity).toBe(AppError.Severity.CRITICAL);
    });

    it("keeps the metadata it is given", () => {
      const cause = new Error("Underlying");
      const error = new AppError("Lookup failed", AppError.Type.NOT_FOUND, {
        description: "Loading the profile page",
        severity: AppError.Severity.WARNING,
        displayMessage: "We could not find that user",
        validationErrors: [{ path: "id", message: "Unknown id" }],
        context: { userId: 1 },
        id: "fixed-id",
        cause,
      });

      expect(error.description).toBe("Loading the profile page");
      expect(error.severity).toBe(AppError.Severity.WARNING);
      expect(error.displayMessage).toBe("We could not find that user");
      expect(error.validationErrors).toEqual([
        { path: "id", message: "Unknown id" },
      ]);
      expect(error.context).toEqual({ userId: 1 });
      expect(error.id).toBe("fixed-id");
      expect(error.cause).toBe(cause);
    });

    it("falls back to the default display message for its type and locale", () => {
      for (const locale of LOCALES) {
        vi.mocked(resolveLocale).mockReturnValue(locale);

        expect(new AppError("x", AppError.Type.AUTH).displayMessage).toBe(
          translations[locale].errors.AUTH,
        );
      }
    });

    it.each([
      AppError.Type.SERVICE,
      AppError.Type.TECHNICAL,
      AppError.Type.DATABASE,
      AppError.Type.EXTERNAL,
      AppError.Type.CLIENT,
      AppError.Type.UNKNOWN,
      AppError.Type.UNPROCESSABLE_ENTITY,
    ])("gives %s the generic display message", (type) => {
      for (const locale of LOCALES) {
        vi.mocked(resolveLocale).mockReturnValue(locale);

        expect(new AppError("x", type).displayMessage).toBe(
          translations[locale].errors.default,
        );
      }
    });
  });

  describe("reporting", () => {
    it.each([
      [AppError.Severity.INFO, "info"],
      [AppError.Severity.WARNING, "warn"],
      [AppError.Severity.ERROR, "error"],
      [AppError.Severity.CRITICAL, "error"],
    ] as const)("logs %s errors with console.%s", (severity, method) => {
      new AppError("Boom", AppError.Type.SERVICE, { severity });

      expect(console[method]).toHaveBeenCalledOnce();
    });

    it("logs one JSON line with what tracing it back needs", () => {
      const cause = new Error("Connection refused");
      const error = new AppError("Lookup failed", AppError.Type.DATABASE, {
        description: "Loading the profile page",
        context: { userId: 1 },
        cause,
      });

      const line = vi.mocked(console.error).mock.calls[0][0] as string;
      expect(line).not.toContain("\n");
      expect(JSON.parse(line)).toEqual({
        level: "error",
        message: "Lookup failed",
        error: {
          id: error.id,
          type: "DATABASE",
          severity: "ERROR",
          description: "Loading the profile page",
          context: { userId: 1 },
          stack: error.stack,
          cause: {
            name: "Error",
            message: "Connection refused",
            stack: cause.stack,
          },
        },
      });
    });

    it("reports itself to analytics on construction", () => {
      const error = new AppError("Boom", AppError.Type.SERVICE);

      expect(captureAppError).toHaveBeenCalledWith(error, undefined);
    });

    it("skips the console when logging is disabled, but still reports", () => {
      const error = new AppError("Boom", AppError.Type.SERVICE, {
        disableLogging: true,
      });

      expect(console.error).not.toHaveBeenCalled();
      expect(console.warn).not.toHaveBeenCalled();
      expect(console.info).not.toHaveBeenCalled();
      expect(captureAppError).toHaveBeenCalledWith(error, undefined);
    });

    it("skips analytics when capture is turned off, but still logs", () => {
      const error = new AppError("Boom", AppError.Type.SERVICE, {
        capture: false,
      });

      expect(captureAppError).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining(error.id),
      );
    });
  });

  describe("capture by type", () => {
    it.each([
      AppError.Type.AUTH,
      AppError.Type.FORBIDDEN,
      AppError.Type.VALIDATION,
      AppError.Type.NOT_FOUND,
      AppError.Type.PAYLOAD_TOO_LARGE,
      AppError.Type.UNPROCESSABLE_ENTITY,
      AppError.Type.RATE_LIMITED,
      AppError.Type.CONFLICT,
    ])("only logs a %s error, which the caller caused", (type) => {
      const error = new AppError("Expected", type);

      expect(captureAppError).not.toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining(error.id),
      );
    });

    it.each([
      AppError.Type.NETWORK,
      AppError.Type.DATABASE,
      AppError.Type.TECHNICAL,
      AppError.Type.UNAVAILABLE,
    ])("reports a %s error", (type) => {
      const error = new AppError("Broken", type);

      expect(captureAppError).toHaveBeenCalledWith(error, undefined);
    });

    it("reports an expected type when the call site asks", () => {
      const error = new AppError("Suspicious", AppError.Type.FORBIDDEN, {
        capture: true,
      });

      expect(captureAppError).toHaveBeenCalledWith(error, undefined);
    });
  });

  describe("getValidationErrorByPath", () => {
    const error = () =>
      new AppError("Invalid", AppError.Type.VALIDATION, {
        validationErrors: [
          { path: "title", message: "Required" },
          { path: "author.name", message: "Too short" },
        ],
      });

    it("finds the message for a field", () => {
      expect(error().getValidationErrorByPath("author.name")).toBe("Too short");
    });

    it("returns undefined for a field without an error", () => {
      expect(error().getValidationErrorByPath("body")).toBeUndefined();
    });

    it("returns undefined when there are no validation errors at all", () => {
      const withoutErrors = new AppError("Invalid", AppError.Type.VALIDATION);

      expect(withoutErrors.getValidationErrorByPath("title")).toBeUndefined();
    });
  });

  describe("isType", () => {
    it("is true only for the error’s own type", () => {
      const error = new AppError("Denied", AppError.Type.AUTH);

      expect(error.isType(AppError.Type.AUTH)).toBe(true);
      expect(error.isType(AppError.Type.NOT_FOUND)).toBe(false);
    });
  });

  describe("response", () => {
    it("exposes only what is safe to send to a client", () => {
      const error = new AppError("Row 4 is corrupt", AppError.Type.DATABASE, {
        displayMessage: "Something went wrong",
        validationErrors: [{ path: "title", message: "Required" }],
        context: { connectionString: "secret" },
        description: "Loading todos",
        id: "error-id",
      });

      expect(error.response()).toEqual({
        message: "Something went wrong",
        type: AppError.Type.DATABASE,
        validationErrors: [{ path: "title", message: "Required" }],
        id: "error-id",
      });
    });
  });

  describe("parseResponse", () => {
    const response: ErrorResponse = {
      message: "Resource not found",
      type: AppError.Type.NOT_FOUND,
      validationErrors: [{ path: "id", message: "Unknown id" }],
      id: "server-id",
    };

    it("rebuilds the error the server reported", () => {
      const error = AppError.parseResponse("Status 404", response, {
        description: "Deleting a todo",
      });

      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe("Status 404");
      expect(error.type).toBe(AppError.Type.NOT_FOUND);
      expect(error.displayMessage).toBe("Resource not found");
      expect(error.validationErrors).toEqual(response.validationErrors);
      expect(error.description).toBe("Deleting a todo");
    });

    it("keeps the server’s id and does not report the error twice", () => {
      const error = AppError.parseResponse("Status 404", response);

      expect(error.id).toBe("server-id");
      expect(captureAppError).not.toHaveBeenCalled();
    });
  });

  describe("from", () => {
    it("wraps an Error, keeping its message and itself as the cause", () => {
      const cause = new Error("Connection refused");

      const error = AppError.from(cause, AppError.Type.NETWORK, {
        description: "Processing request",
      });

      expect(error.message).toBe("Connection refused");
      expect(error.type).toBe(AppError.Type.NETWORK);
      expect(error.cause).toBe(cause);
      expect(error.description).toBe("Processing request");
    });

    it("falls back to the type as the message for an Error without one", () => {
      const error = AppError.from(new Error(), AppError.Type.FORBIDDEN);

      expect(error.message).toBe(AppError.Type.FORBIDDEN);
    });

    it("falls back to the type as the message for a non-Error value", () => {
      const error = AppError.from("nope", AppError.Type.UNKNOWN);

      expect(error.message).toBe(AppError.Type.UNKNOWN);
      expect(error.cause).toBe("nope");
    });

    it("wraps an AppError like any other error", () => {
      const inner = new AppError("Inner", AppError.Type.DATABASE);

      const error = AppError.from(inner, AppError.Type.SERVICE);

      expect(error).not.toBe(inner);
      expect(error.type).toBe(AppError.Type.SERVICE);
      expect(error.cause).toBe(inner);
    });
  });

  describe("fromInternal", () => {
    it("passes an existing AppError through untouched", () => {
      const inner = new AppError("Inner", AppError.Type.DATABASE);
      vi.mocked(captureAppError).mockClear();

      const error = AppError.fromInternal(inner, AppError.Type.SERVICE);

      expect(error).toBe(inner);
      expect(error.type).toBe(AppError.Type.DATABASE);
      expect(captureAppError).not.toHaveBeenCalled();
    });

    it("wraps anything that is not an AppError", () => {
      const cause = new Error("Boom");

      const error = AppError.fromInternal(cause, AppError.Type.SERVICE);

      expect(error.type).toBe(AppError.Type.SERVICE);
      expect(error.cause).toBe(cause);
      expect(captureAppError).toHaveBeenCalledWith(error, undefined);
    });
  });
});

describe.runIf(OTHER_LOCALE)("locale changes between errors", () => {
  beforeEach(() => {
    vi.mocked(resolveLocale).mockReturnValue(OTHER_LOCALE);
  });

  it("translates the default message for the active locale", () => {
    expect(new AppError("x", AppError.Type.TIMEOUT).displayMessage).toBe(
      translations[OTHER_LOCALE].errors.TIMEOUT,
    );
  });
});
