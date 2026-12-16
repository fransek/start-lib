import type { Mock } from "vitest";
import { vi } from "vitest";

export const authClient: { getSession: Mock; signOut: Mock } = {
  getSession: vi.fn(),
  signOut: vi.fn(),
};
