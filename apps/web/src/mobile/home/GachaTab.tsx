import {
  type GachaPull,
  pullFor,
  rarityOfContent,
  type SimContext,
  sparkFor,
} from "@falconess/sim";
import { useState } from "react";
import { readAccount, writeAccount } from "../../game/account";
import { browserStore } from "../../game/storage";
import { formatFixed, formatInt } from "../../text/format";
import { gameText, ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import g from "./Gacha.module.css";
import { gachaOdds, newOnes, withSeed } from "./gacha";
import { Portrait } from "./Home";
import h from "./Home.module.css";

/** What a roll gave, as its result shows it. */
type Shown = { readonly id: string; readonly isNew: boolean };

/**
 * «Gacha» (etapa 3, paso 6; owner 2026-12-21): the launch banner, even. Before pulling it shows
 * each one's chance, the price and the spark (its points, its price and the half that passes to
 * the next banner); a pull pays from the feathers and draws from the account's seed (`pullFor`).
 * Every pull is a Falconess (ADR-0026 §7); a repeated one raises her cosmetic level.
 */
export function GachaTab({ ctx, onAccount }: { ctx: SimContext; onAccount: () => void }) {
  const economy = ctx.content.economy;
  const pool = economy?.pools.find((p) => p.kind === "falconess");
  const [shown, setShown] = useState<readonly Shown[]>();
  const [picking, setPicking] = useState(false);
  if (!economy || !pool) return null;
  const rarityOf = rarityOfContent(ctx.content);
  const account = readAccount();
  const cost = economy.pullCost;
  const points = account.spark?.pool === pool.id ? account.spark.points : 0;
  const name = (id: string) => {
    const f = ctx.content.falconess.get(id);
    return f ? gameText(f.textKey) : id;
  };

  const show = (before: typeof account, results: readonly GachaPull[]) => {
    const ids = results.map((r) => r.itemId);
    const isNew = newOnes(before, ids);
    setShown(ids.flatMap((id, i) => (id === undefined ? [] : [{ id, isNew: isNew[i] === true }])));
    onAccount();
  };
  const pull = (n: number) => {
    const before = withSeed(readAccount());
    const r = pullFor(before, pool, cost, rarityOf, n);
    if (!r || !writeAccount(browserStore(), r.account)) return;
    show(before, r.results);
  };
  const spark = (id: string) => {
    const before = readAccount();
    const r = sparkFor(before, pool, id, rarityOf);
    if (!r || !writeAccount(browserStore(), r.account)) return;
    setPicking(false);
    show(before, r.results);
  };

  return (
    <div className={cx(h.page, g.page)} id="m-gacha">
      <div className={h.plate}>
        <h1 className={h.title}>{ui("ui.m.tab.gacha")}</h1>
        <p className={h.plateLine}>{ui("ui.m.gacha.banner")}</p>
      </div>
      {shown ? (
        <>
          <div className={cx(h.panelBox, g.box)} id="m-gacha-resultado">
            <p className={g.lead}>{ui("ui.m.gacha.result")}</p>
            <ul className={g.list}>
              {shown.map((s, i) => (
                // a roll can repeat a Falconess: the place in it is the key
                // biome-ignore lint/suspicious/noArrayIndexKey: the results never reorder
                <li key={i} className={g.row} data-gacha-result={s.id}>
                  <Portrait ctx={ctx} falconessId={s.id} />
                  <span className={g.name}>{name(s.id)}</span>
                  <span className={cx(g.tag, s.isNew && g.tagNew)}>
                    {ui(s.isNew ? "ui.m.gacha.new" : "ui.m.gacha.copy")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className={g.go}
            id="m-gacha-seguir"
            onClick={() => setShown(undefined)}
          >
            {ui("ui.m.gacha.next")}
          </button>
        </>
      ) : picking ? (
        <>
          <div className={cx(h.panelBox, g.box)} id="m-chispa-elegir">
            <p className={g.lead}>{ui("ui.m.gacha.pick")}</p>
            <ul className={g.list}>
              {pool.items.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    className={g.pickRow}
                    id={`m-chispa-${id}`}
                    onClick={() => spark(id)}
                  >
                    <Portrait ctx={ctx} falconessId={id} />
                    <span className={g.name}>{name(id)}</span>
                    <span className={g.tag}>{ownedLine(account.owned[id] ?? 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className={g.back}
            id="m-chispa-volver"
            onClick={() => setPicking(false)}
          >
            {ui("ui.m.gacha.back")}
          </button>
        </>
      ) : (
        <>
          <div className={cx(h.panelBox, g.box)}>
            <p className={g.lead}>{ui("ui.m.gacha.lead")}</p>
            <ul className={g.list} id="m-gacha-prob">
              {gachaOdds(pool, rarityOf).map((o) => (
                <li key={o.id} className={g.row} data-odds={o.id}>
                  <Portrait ctx={ctx} falconessId={o.id} />
                  <span className={g.name}>
                    {name(o.id)}
                    <span className={g.owned}>{ownedLine(account.owned[o.id] ?? 0)}</span>
                  </span>
                  <span className={g.pct}>
                    {ui("ui.m.gacha.percent", { n: formatPercent(o.percent) })}
                  </span>
                </li>
              ))}
            </ul>
            <div className={g.spark} id="m-gacha-chispa">
              <p className={g.sparkHead}>{ui("ui.m.gacha.spark", { n: points, max: pool.pity })}</p>
              <div className={g.bar} aria-hidden="true">
                <span style={{ width: `${Math.min(100, (points * 100) / pool.pity)}%` }} />
              </div>
              <p className={g.note}>{ui("ui.m.gacha.spark.line", { max: pool.pity })}</p>
              <p className={g.note} id="m-gacha-pasan">
                {ui("ui.m.gacha.spark.carry")}
              </p>
              {points >= pool.pity && (
                <button
                  type="button"
                  className={g.go}
                  id="m-gacha-canjear"
                  onClick={() => setPicking(true)}
                >
                  {ui("ui.m.gacha.spark.use")}
                </button>
              )}
            </div>
          </div>
          <div className={g.foot}>
            {[1, 10].map((n) => (
              <button
                key={n}
                type="button"
                className={g.pull}
                id={`m-gacha-${n}`}
                disabled={account.feathers < n * cost}
                onClick={() => pull(n)}
              >
                <span>{ui("ui.m.gacha.pull", { n })}</span>
                <span className={g.cost}>{ui("ui.m.gacha.cost", { n: formatInt(n * cost) })}</span>
              </button>
            ))}
          </div>
          {account.feathers < cost && (
            <p className={g.short} id="m-gacha-faltan">
              {ui("ui.m.gacha.short", { n: formatInt(cost - account.feathers) })}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function ownedLine(copies: number): string {
  return copies > 0 ? ui("ui.m.gacha.owned", { n: copies }) : ui("ui.m.gacha.notOwned");
}

/** A chance as the banner shows it: a whole number, or one decimal when it has one. */
function formatPercent(p: number): string {
  const tenths = Math.round(p * 10);
  return tenths % 10 === 0 ? formatInt(tenths / 10) : formatFixed(tenths, 10, 1);
}
