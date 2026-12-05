import { describe, expect, it } from "vitest";
import { argPath } from "./args.js";

describe("argPath: a path flag, against the repository's root", () => {
  const root = "/repo/";
  it("keeps an absolute path as it is", () => {
    // `--out /tmp/x` wrote into `<repo>/tmp/x` while it was joined to the root
    expect(argPath({ out: "/tmp/x" }, "out", "out/barandas", root)).toBe("/tmp/x");
  });
  it("puts a relative path, or the fallback, under the root", () => {
    expect(argPath({ out: "out/mine" }, "out", "out/barandas", root)).toBe("/repo/out/mine");
    expect(argPath({}, "out", "out/barandas", root)).toBe("/repo/out/barandas");
  });
});
