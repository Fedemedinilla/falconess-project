import { NEW_ACCOUNT } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { chooseStarter, needsStarter } from "./starter";

const STARTERS = ["peregrina", "cernicala", "caracara"] as const;

describe("the starter choice (ADR-0026 §8)", () => {
  it("is offered to an account without a starter, and only then", () => {
    expect(needsStarter(NEW_ACCOUNT, STARTERS)).toBe(true);
    expect(needsStarter({ ...NEW_ACCOUNT, starter: "caracara" }, STARTERS)).toBe(false);
  });

  it("is not offered when the content has no starters", () => {
    expect(needsStarter(NEW_ACCOUNT, [])).toBe(false);
  });

  it("keeps the starter and her first copy, and nothing else of the account moves", () => {
    const before = { ...NEW_ACCOUNT, feathers: 40, owned: { eleonora: 2 } };
    const after = chooseStarter(before, "cernicala", STARTERS);
    expect(after).toEqual({
      ...before,
      starter: "cernicala",
      owned: { eleonora: 2, cernicala: 1 },
    });
  });

  it("does not take a copy away from one she already has", () => {
    const after = chooseStarter({ ...NEW_ACCOUNT, owned: { peregrina: 3 } }, "peregrina", STARTERS);
    expect(after.owned.peregrina).toBe(3);
  });

  it("refuses one that is not a starter, and a second choice", () => {
    expect(() => chooseStarter(NEW_ACCOUNT, "eleonora", STARTERS)).toThrow();
    const chosen = chooseStarter(NEW_ACCOUNT, "peregrina", STARTERS);
    expect(() => chooseStarter(chosen, "caracara", STARTERS)).toThrow();
  });
});
