import { afterEach, describe, expect, it, vi } from "vitest";
import { ACCOUNT_KEY, readAccount } from "./account";
import {
  browserStore,
  canWrite,
  GM_PREFIX,
  type KeyValueStore,
  prefixed,
  writeKey,
} from "./storage";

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

describe("the game-master build keeps its own things (GM_PREFIX)", () => {
  const plain = (data: Map<string, string>) => ({
    get length() {
      return data.size;
    },
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  });

  it("a prefixed store neither reads, writes nor erases a key of the other", () => {
    const data = new Map([["a", "demo"]]);
    const gm: KeyValueStore = prefixed(plain(data), GM_PREFIX);
    expect(gm.getItem("a")).toBeNull();
    gm.removeItem("a");
    gm.setItem("a", "gm");
    expect(gm.getItem("a")).toBe("gm");
    expect(Object.fromEntries(data)).toEqual({ a: "demo", "gm/a": "gm" });
    gm.removeItem("a");
    expect(Object.fromEntries(data)).toEqual({ a: "demo" });
  });

  it("both of the page's stores carry it in that build, and only in that one", async () => {
    for (const [mode, prefix] of [
      ["gm", GM_PREFIX],
      ["production", ""],
      ["artifact", ""],
    ] as const) {
      const local = new Map<string, string>();
      const session = new Map<string, string>();
      vi.stubGlobal("localStorage", plain(local));
      vi.stubGlobal("sessionStorage", plain(session));
      vi.stubEnv("MODE", mode);
      vi.resetModules();
      const page = await import("./storage");
      page.writeKey(page.browserStore(), "k", "1");
      page.writeKey(page.sessionStore(), "k", "2");
      expect([[...local], [...session]], mode).toEqual([
        [[`${prefix}k`, "1"]],
        [[`${prefix}k`, "2"]],
      ]);
    }
    vi.unstubAllEnvs();
    vi.resetModules();
  });
});
