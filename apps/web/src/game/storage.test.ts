import { afterEach, describe, expect, it, vi } from "vitest";
import { ACCOUNT_KEY, readAccount } from "./account";
import { browserStore, canWrite, writeKey } from "./storage";

/** A browser's storage with `data` in it that has no room left. */
function fullStorage(data: Map<string, string>) {
  return {
    get length() {
      return data.size;
    },
    getItem: (k: string) => data.get(k) ?? null,
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError");
    },
    removeItem: (k: string) => void data.delete(k),
  };
}
afterEach(() => vi.unstubAllGlobals());

describe("a full storage refuses writes, not reads", () => {
  it("the account it holds is still read, never shown as a new one", () => {
    const saved = {
      v: 1,
      feathers: 5400,
      credited: [],
      firstGrade: [],
      starter: "peregrina",
      owned: { peregrina: 1 },
    };
    vi.stubGlobal("localStorage", fullStorage(new Map([[ACCOUNT_KEY, JSON.stringify(saved)]])));
    expect(readAccount(browserStore())).toEqual(saved);
    expect(canWrite(browserStore())).toBe(false);
    expect(writeKey(browserStore(), "k", "v")).toBe(false);
  });

  it("one that takes nothing and holds nothing is no store (old private windows)", () => {
    vi.stubGlobal("localStorage", fullStorage(new Map()));
    expect(browserStore()).toBeUndefined();
  });

  it("one the page may not touch is no store", () => {
    vi.stubGlobal("localStorage", {
      length: 3,
      setItem: () => {
        throw new DOMException("no", "SecurityError");
      },
    });
    expect(browserStore()).toBeUndefined();
    expect(canWrite(undefined)).toBe(false);
  });
});
