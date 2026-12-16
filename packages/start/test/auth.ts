import type { Mock } from "vitest";
import { vi } from "vitest";

export const auth: { api: { getSession: Mock } } = {
  api: { getSession: vi.fn() },
};
