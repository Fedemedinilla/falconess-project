import type { SimContext } from "@falconess/sim";
import { useEffect, useState } from "react";
import { readAccount, writeAccount } from "../../game/account";
import { browserStore } from "../../game/storage";
import { gameText, ui } from "../../text/ui";
import { isRepeatTap } from "../../ui/tap";
import s from "../Mobile.module.css";
import { type PickStage, PickSteps } from "./Pick";
import p from "./Pick.module.css";
import st from "./Starter.module.css";
import { chooseStarter } from "./starter";

/**
 * The first time the game opens (ADR-0026 §8): the three starters on the season's deck (R3), her
 * sheet with her stats, her unique skill and her line, and «Elegir» with a confirm, because the
 * choice is kept once and never changes. The others come from the gacha.
 */
export function StarterScreen({
  ctx,
  starters,
  onChosen,
  onPick,
}: {
  ctx: SimContext;
  starters: readonly string[];
  onChosen: (falconessId: string) => void;
  /** The Falconess picked: the home's theme follows her team. */
  onPick?: (falconessId: string) => void;
}) {
  const roster = starters.flatMap((id) => ctx.content.falconess.get(id) ?? []);
  const [picked, setPicked] = useState(() => roster[0]?.id ?? "peregrina");
  const [stage, setStage] = useState<PickStage>("pick");
  const [dir, setDir] = useState<"in" | "out">();
  const [confirming, setConfirming] = useState(false);
  const toSheet = () => {
    setStage("sheet");
    setDir("in");
  };
  const toPick = () => {
    setStage("pick");
    setDir("out");
    setConfirming(false);
  };
  useEffect(() => {
    if (stage === "pick") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      setStage("pick");
      setDir("out");
      setConfirming(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);
  const name = gameText(ctx.content.getFalconess(picked).textKey);
  const choose = () => {
    const account = readAccount();
    // chosen in another tab since this one opened: she is the starter, once and for good
    if (account.starter !== undefined) return onChosen(account.starter);
    writeAccount(browserStore(), chooseStarter(account, picked, starters));
    onChosen(picked);
  };
  const sheetFoot = confirming ? (
    <>
      <p className={st.note} id="m-inicial-aviso">
        {ui("ui.m.starter.confirm.line", { name })}
      </p>
      <button
        type="button"
        className={p.go}
        id="m-inicial-confirmar"
        onClick={(e) => {
          if (!isRepeatTap(e)) choose();
        }}
      >
        {ui("ui.m.starter.confirm", { name })} <span aria-hidden="true">▸</span>
      </button>
      <button
        type="button"
        className={st.again}
        id="m-inicial-otra"
        onClick={(e) => {
          if (!isRepeatTap(e)) setConfirming(false);
        }}
      >
        {ui("ui.m.starter.again")}
      </button>
    </>
  ) : (
    <button
      type="button"
      className={p.go}
      id="m-inicial-elegir"
      onClick={(e) => {
        if (!isRepeatTap(e)) setConfirming(true);
      }}
    >
      {ui("ui.m.starter.choose", { name })} <span aria-hidden="true">▸</span>
      <span className={p.goSub}>{ui("ui.m.starter.choose.sub")}</span>
    </button>
  );
  return (
    <div className={s.screen} id="m-inicial">
      <PickSteps
        ctx={ctx}
        roster={roster}
        picked={picked}
        stage={stage}
        dir={dir}
        steps={2}
        heading={{ title: ui("ui.m.starter.title"), hint: ui("ui.m.starter.hint") }}
        onPick={(id, repeat) => {
          if (id !== picked) {
            setPicked(id);
            onPick?.(id);
          } else if (stage === "pick" && !repeat) toSheet();
        }}
        onSee={toSheet}
        onBack={toPick}
        sheetFoot={sheetFoot}
      />
    </div>
  );
}
