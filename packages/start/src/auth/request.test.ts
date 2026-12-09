import { describe, expect, it } from "vitest";
import { AppError } from "../error/error";
import { DEFAULT_LOCALE } from "../i18n/config";
import { perLocale } from "../i18n/testing";
import { processAuthRequest } from "./request";

describe("processAuthRequest", () => {
  it("resolves to the data of a successful call", async () => {
    const [error, data] = await processAuthRequest(
      Promise.resolve({ data: { id: "user-1" }, error: null }),
    );

    expect(error).toBeNull();
    expect(data).toEqual({ id: "user-1" });
  });

  it("localizes a failure by its code", async () => {
    const [error] = await processAuthRequest(
      Promise.resolve({
        data: null,
        error: { code: "INVALID_EMAIL_OR_PASSWORD", status: 401 },
      }),
      {
        messagesByCode: {
          INVALID_EMAIL_OR_PASSWORD: perLocale(
            (locale) => `Wrong password (${locale})`,
          ),
        },
      },
    );

    expect(error?.type).toBe(AppError.Type.AUTH);
    expect(error?.displayMessage).toBe(`Wrong password (${DEFAULT_LOCALE})`);
  });

  it("reports Better Auth's rate limit as RATE_LIMITED", async () => {
    const [error] = await processAuthRequest(
      Promise.resolve({
        data: null,
        error: { message: "Too many requests.", status: 429 },
      }),
    );

    expect(error?.type).toBe(AppError.Type.RATE_LIMITED);
  });
});
