import { describe, expect, it } from "vitest";
import { captureAppError } from "../analytics/utils";
import {
  mapErrorTypeToStatus,
  mapStatusToErrorType,
} from "../api/communication";
import { translations } from "../app/translations";
import { DEFAULT_LOCALE } from "../i18n/config";
import { ERROR_TYPE } from "./constants";
import { AppError } from "./error";
import { errorResponseSchema } from "./schemas";

// The fixture config declares PAYMENT_REQUIRED (402, defaults) and
// UPSTREAM_DOWN (503, CRITICAL, not captured).
describe("an application's own error types", () => {
  it("are on AppError.Type beside the built-in ones", () => {
    expect(AppError.Type.PAYMENT_REQUIRED).toBe("PAYMENT_REQUIRED");
    expect(AppError.Type.NOT_FOUND).toBe("NOT_FOUND");
    expect(Object.keys(ERROR_TYPE).at(-1)).toBe("UPSTREAM_DOWN");
  });

  it("are served with their own status, and found from it", () => {
    expect(mapErrorTypeToStatus(AppError.Type.PAYMENT_REQUIRED)).toBe(402);
    expect(mapStatusToErrorType(402)).toBe("PAYMENT_REQUIRED");
  });

  it("leave a shared status to the built-in type", () => {
    expect(mapErrorTypeToStatus(AppError.Type.UPSTREAM_DOWN)).toBe(503);
    expect(mapStatusToErrorType(503)).toBe("NETWORK");
  });

  it("default severity and capture by status, like the built-in types", () => {
    const error = new AppError("Card declined", AppError.Type.PAYMENT_REQUIRED);

    expect(error.severity).toBe(AppError.Severity.WARNING);
    expect(captureAppError).not.toHaveBeenCalled();
  });

  it("take the severity and capture they are given", () => {
    const error = new AppError("Upstream down", AppError.Type.UPSTREAM_DOWN);

    expect(error.severity).toBe(AppError.Severity.CRITICAL);
    expect(captureAppError).not.toHaveBeenCalled();
  });

  it("fall back to the default message without a translation", () => {
    const error = new AppError("Card declined", AppError.Type.PAYMENT_REQUIRED);

    expect(error.displayMessage).toBe(
      translations[DEFAULT_LOCALE].errors.default,
    );
  });

  it("survive the trip to the browser", () => {
    const error = new AppError("Card declined", AppError.Type.PAYMENT_REQUIRED);
    const parsed = errorResponseSchema.safeParse(error.response());

    expect(parsed.success).toBe(true);
    expect(
      AppError.parseResponse("Paying", error.response()).isType(
        AppError.Type.PAYMENT_REQUIRED,
      ),
    ).toBe(true);
  });
});
