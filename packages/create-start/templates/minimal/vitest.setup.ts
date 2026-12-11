import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  // Silence `AppError`'s own logging, but keep the calls inspectable so tests
  // can assert which console method was used.
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});
