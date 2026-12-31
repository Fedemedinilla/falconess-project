import type { Grade, StatName } from "@falconess/schema";
import { Grade as GradeEnum, STAT_NAMES } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { useState } from "react";
import { addFeathers, clearAccount } from "../game/account";
import { addBox, clearBoxes, MAX_BOXES, readBoxes } from "../game/boxes";
import {
  advanceClock,
  BOTTLE_POINTS,
  clearEnergy,
  drinkBottle,
  ENERGY_MAX,
  type Energy,
  readEnergy,
  writeEnergy,
} from "../game/energy";
import { browserStore } from "../game/storage";
import { gmBox } from "../gm/boxes";
import { testBoxes } from "../gm/testBoxes";
import { gameText, ui } from "../text/ui";
import { boxText } from "./boxText";
import s from "./Mobile.module.css";

type Stars = 1 | 2 | 3;

const HOUR = 60 * 60 * 1000;
const FEATHERS_STEP = 1000;

/**
 * The game-master panel (owner 2026-12-01), only in the game-master build (`gm/flag.ts`): energy
 * and its bottles by hand, the account's silver feathers, a clock to move forward, and black boxes
 * made to order (one, or enough to fill the inventory), to test items and inheritance without
 * playing for them (ADR-0021). `onBoxes` tells the select screen to read its boxes and account
 * again.
 */
export function GmPanel({
  ctx,
  energy,
  onEnergy,
  onBoxes,
}: {
  ctx: SimContext;
  energy: Energy;
  onEnergy: (e: Energy) => void;
  onBoxes: () => void;
}) {
  const roster = [...ctx.content.falconess.values()];
  const skills = [...ctx.content.skills.values()].filter(
    (k) => k.kind === "active" && k.uniqueTo === undefined,
  );
  const [falconessId, setFalconessId] = useState(roster[0]?.id ?? "peregrina");
  const [grade, setGrade] = useState<Grade>("A");
  const [stat, setStat] = useState<StatName>("agility");
  const [stars, setStars] = useState<Stars>(2);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [unique, setUnique] = useState(false);
  const [grandparents, setGrandparents] = useState<0 | 1 | 2>(0);
  const [charges, setCharges] = useState<0 | 1 | 2>(2);
  const [made, setMade] = useState<string>();

  const set = (e: Energy) => {
    writeEnergy(browserStore(), e);
    onEnergy(e);
  };
  const now = () => Date.now();
  const slots = ctx.content.economy?.account?.boxSlots ?? MAX_BOXES;
  const order = (tag: string) =>
    gmBox(ctx, {
      falconessId,
      grade,
      stat,
      stars,
      skills: picked.map((id) => ({ id, stars })),
      unique,
      grandparents,
      charges,
      tag,
    });
  const toggleSkill = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));

  return (
    <details className={s.heir} id="m-gm">
      <summary className={s.heirT}>
        <b>{ui("ui.gm.title")}</b>
      </summary>
      {/* the pages of gm/pvp/main.tsx; their texts stay out of the players' build */}
      <p className={s.heirS}>
        <a id="m-gm-creador" href="#creador">
          PvP
        </a>{" "}
        ·{" "}
        <a id="m-gm-medir" href="#medir">
          FPS
        </a>
      </p>
      <p className={s.heirS} id="m-gm-energia">
        {ui("ui.gm.energy", { points: energy.points, max: ENERGY_MAX, bottles: energy.bottles })}
      </p>
      <div className={s.diff}>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-botella"
          disabled={energy.bottles <= 0}
          onClick={() => {
            const e = drinkBottle(readEnergy(browserStore(), now()), now());
            if (e) set(e);
          }}
        >
          {ui("ui.gm.energy.drink", { n: BOTTLE_POINTS })}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-dar-botella"
          onClick={() => {
            const e = readEnergy(browserStore(), now());
            set({ ...e, bottles: e.bottles + 1 });
          }}
        >
          {ui("ui.gm.energy.give")}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-llenar"
          onClick={() =>
            set({ ...readEnergy(browserStore(), now()), points: ENERGY_MAX, at: now() })
          }
        >
          {ui("ui.gm.energy.fill")}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-vaciar"
          onClick={() => set({ ...readEnergy(browserStore(), now()), points: 0, at: now() })}
        >
          {ui("ui.gm.energy.empty")}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-reloj"
          onClick={() => set(advanceClock(readEnergy(browserStore(), now()), HOUR, now()))}
        >
          {ui("ui.gm.clock")}
        </button>
      </div>
      <div className={s.diff}>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-plumas-mas"
          onClick={() => {
            addFeathers(FEATHERS_STEP);
            onBoxes();
          }}
        >
          {ui("ui.gm.feathers.add", { n: FEATHERS_STEP })}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-plumas-menos"
          onClick={() => {
            addFeathers(-FEATHERS_STEP);
            onBoxes();
          }}
        >
          {ui("ui.gm.feathers.take", { n: FEATHERS_STEP })}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-borrar-todo"
          onClick={() => {
            clearAccount();
            clearBoxes();
            clearEnergy(browserStore());
            onEnergy(readEnergy(browserStore(), now()));
            setMade(undefined);
            onBoxes();
          }}
        >
          {ui("ui.gm.reset")}
        </button>
      </div>

      <fieldset className={s.heir} id="m-gm-caja">
        <legend className={s.heirT}>
          <b>{ui("ui.gm.box")}</b>
        </legend>
        <label className={s.heirS}>
          {ui("ui.gm.box.falconess")}{" "}
          <select
            id="m-gm-caja-falconess"
            value={falconessId}
            onChange={(e) => setFalconessId(e.target.value)}
          >
            {roster.map((f) => (
              <option key={f.id} value={f.id}>
                {gameText(f.textKey)}
              </option>
            ))}
          </select>
        </label>
        <label className={s.heirS}>
          {ui("ui.gm.box.grade")}{" "}
          <select
            id="m-gm-caja-nota"
            value={grade}
            onChange={(e) => setGrade(GradeEnum.parse(e.target.value))}
          >
            {GradeEnum.options.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className={s.heirS}>
          {ui("ui.gm.box.stat")}{" "}
          <select
            id="m-gm-caja-stat"
            value={stat}
            onChange={(e) => setStat(STAT_NAMES.find((x) => x === e.target.value) ?? "agility")}
          >
            {STAT_NAMES.map((x) => (
              <option key={x} value={x}>
                {gameText(`stat.${x}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={s.heirS}>
          {ui("ui.gm.box.stars")}{" "}
          <select
            id="m-gm-caja-estrellas"
            value={stars}
            onChange={(e) => setStars(e.target.value === "3" ? 3 : e.target.value === "1" ? 1 : 2)}
          >
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)}
              </option>
            ))}
          </select>
        </label>
        <p className={s.heirS}>{ui("ui.gm.box.skills")}</p>
        {skills.map((k) => (
          <label key={k.id} className={s.heirS}>
            <input
              type="checkbox"
              data-skill={k.id}
              checked={picked.includes(k.id)}
              disabled={!picked.includes(k.id) && picked.length >= 3}
              onChange={() => toggleSkill(k.id)}
            />{" "}
            {gameText(`skill.${k.id}`)}
          </label>
        ))}
        <label className={s.heirS}>
          <input
            type="checkbox"
            id="m-gm-caja-unica"
            checked={unique}
            onChange={(e) => setUnique(e.target.checked)}
          />{" "}
          {ui("ui.gm.box.unique")}
        </label>
        <label className={s.heirS}>
          {ui("ui.gm.box.grandparents")}{" "}
          <select
            id="m-gm-caja-abuelas"
            value={grandparents}
            onChange={(e) =>
              setGrandparents(e.target.value === "2" ? 2 : e.target.value === "1" ? 1 : 0)
            }
          >
            {[0, 1, 2].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className={s.heirS}>
          {ui("ui.gm.box.charges")}{" "}
          <select
            id="m-gm-caja-cargas"
            value={charges}
            onChange={(e) =>
              setCharges(e.target.value === "0" ? 0 : e.target.value === "1" ? 1 : 2)
            }
          >
            {[0, 1, 2].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-caja-crear"
          onClick={() => {
            const box = order(String(Date.now()));
            addBox(box, undefined, slots);
            setMade(boxText(box));
            onBoxes();
          }}
        >
          {ui("ui.gm.box.create")}
        </button>
        {made !== undefined && (
          <p className={s.heirS} id="m-gm-caja-hecha">
            {ui("ui.gm.box.made", { line: made })}
          </p>
        )}
        <button
          type="button"
          className={s.diffB}
          id="m-gm-cajas-llenar"
          onClick={() => {
            const base = Date.now();
            const missing = slots - readBoxes().length;
            for (let i = 0; i < missing; i++) addBox(order(`${base}-${i}`), undefined, slots);
            setMade(undefined);
            onBoxes();
          }}
        >
          {ui("ui.gm.box.fill", { n: slots })}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-cajas-borrar"
          onClick={() => {
            clearBoxes();
            setMade(undefined);
            onBoxes();
          }}
        >
          {ui("ui.gm.box.clear")}
        </button>
        <button
          type="button"
          className={s.diffB}
          id="m-gm-cajas-prueba"
          onClick={() => {
            clearBoxes();
            for (const box of testBoxes(ctx)) addBox(box, undefined, slots);
            setMade(undefined);
            onBoxes();
          }}
        >
          {ui("ui.gm.box.test")}
        </button>
      </fieldset>
    </details>
  );
}
