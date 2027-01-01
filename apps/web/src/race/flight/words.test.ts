import { contentLabels } from "@falconess/race-view";
import { afterEach, describe, expect, it } from "vitest";
import { getContent, simContext } from "../../content/load";
import { setLang } from "../../text/lang";
import { toShown } from "../../text/shown";
import { defaultForm, runFreeRace } from "../free-race";
import { stageWords } from "./words";

describe("the stage's own words", () => {
  afterEach(() => setLang("es"));

  it("says how far ahead she is with the decimal mark of the page's language", () => {
    const log = runFreeRace(simContext(), defaultForm(getContent()));
    const gap = () => stageWords(log, contentLabels(getContent()), () => "neutral").gap(6.45);
    const tenths = (Math.round(toShown(6.45) * 10) / 10).toFixed(1);
    expect(gap()).toBe(`A ${tenths.replace(".", ",")} m`);
    setLang("en");
    expect(gap()).toBe(`${tenths} m back`);
  });
});
