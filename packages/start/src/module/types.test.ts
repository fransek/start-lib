import { Result } from "evercatch";
import { describe, expectTypeOf, it } from "vitest";
import type { LoaderData } from "../api/loader-data";
import type { AppError } from "../error/error";
import type { ModuleProps } from "./types";

const getTodos = async (): Promise<Result<string[], AppError>> => Result.ok([]);

describe("ModuleProps", () => {
  it("has no data prop without a loader", () => {
    expectTypeOf<ModuleProps<"div">>().not.toHaveProperty("data");
  });

  it("types the data prop from the loader", () => {
    expectTypeOf<ModuleProps<"div", typeof getTodos>["data"]>().toEqualTypeOf<
      LoaderData<typeof getTodos>
    >();
  });

  it("can be extended by an interface", () => {
    interface TodosProps extends ModuleProps<"div", typeof getTodos> {
      title: string;
    }

    expectTypeOf<TodosProps["data"]>().toEqualTypeOf<
      LoaderData<typeof getTodos>
    >();
  });
});
