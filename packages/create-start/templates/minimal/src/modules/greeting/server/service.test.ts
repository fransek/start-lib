import { AppError } from "@fransek/start/error";
import { describe, expect, it } from "vitest";
import service from "./service";

describe("greet", () => {
  it("greets the name it is given", () => {
    expect(service.greet("Ada")).toEqual([null, { greeting: "Hello, Ada!" }]);
  });

  it("fails as FORBIDDEN for the name error", () => {
    const [error] = service.greet("Error");

    expect(error).toBeInstanceOf(AppError);
    expect(error?.type).toBe(AppError.Type.FORBIDDEN);
  });
});
