import { type Aptitude, type BlackBox, DISTANCES, POSITIONS, STAT_NAMES } from "@falconess/schema";
import { CURRENT_RULESET, kinProblems, type SimContext, widePm } from "@falconess/sim";
import { useMemo, useState } from "react";
import { copyOrSelect } from "../../app/copy";
import { simContext } from "../../content/load";
import { readHeritableBoxes } from "../../game/boxes";
import { randomSeed } from "../../game/seed";
import { gameBrief } from "../../text/brief";
import { gameText, gameTextOr, ui } from "../../text/ui";
import { Button } from "../../ui/Button";
import { Panel } from "../../ui/Panel";
import { testBoxes } from "../testBoxes";
import s from "./Creator.module.css";
import { creationCode, type ReadCode, readCreationCode } from "./code";
import {
  type CreationDraft,
  drawnLetters,
  finish,
  frameChoices,
  inheritanceOf,
  letterChoices,
  MAX_NAME,
  newDraft,
  ownSkills,
  STAT_RANGE,
  seasonOf,
  skillChoices,
  skillLimit,
  toggleSkill,
} from "./creation";
import { ParentPicker } from "./ParentPicker";
import { dropCreation, type Kept, keepCreation, nextName, readCreations } from "./store";
import { nameOf, positionName, problemText, skillName, statName, tx } from "./text";

type Editing = { readonly id: string; readonly draft: CreationDraft; readonly isNew: boolean };

const newId = () => `${Date.now().toString(36)}-${randomSeed()}`;

/**
 * The creator of the PvP tool (owner 2026-12-26): the Falconess made by hand, one form to make or
 * change one, and their codes in and out. Its season rules are the sim's (`creation.ts`).
 */
export function Creator() {
  const ctx = useMemo(() => simContext(CURRENT_RULESET.version), []);
  const [list, setList] = useState<readonly Kept[]>(() => readCreations());
  const fresh = (from: readonly Kept[]): Editing => ({
    id: newId(),
    isNew: true,
    draft: newDraft(ctx, "peregrina", nextName(from, tx("word")), randomSeed()),
  });
  const [editing, setEditing] = useState<Editing>(() => fresh(list));
  const [notice, setNotice] = useState("");
  const [dropped, setDropped] = useState<Kept>();

  const refresh = () => {
    const next = readCreations();
    setList(next);
    return next;
  };
  const open = (e: Editing) => {
    setEditing(e);
    setNotice("");
    document.getElementById("pvp-form")?.scrollIntoView({ block: "start" });
  };
  const save = (kept: Kept) => {
    const stored = keepCreation(kept);
    const next = refresh();
    setNotice(tx(stored ? "form.saved" : "form.unsaved", { name: kept.made.name }));
    if (stored) setEditing(fresh(next));
  };

  return (
    <main className={s.page} aria-labelledby="pvp-titulo">
      <header className={s.head}>
        <a className={s.back} href="#juego">
          {tx("back")}
        </a>
        <a className={s.back} href="#mesa" id="pvp-ir-mesa">
          {tx("table.title")}
        </a>
        <h1 id="pvp-titulo">{tx("title")}</h1>
        <p>{tx("lead", { ruleset: ctx.ruleset.version })}</p>
      </header>
      <p className={s.notice} role="status" id="pvp-aviso">
        {notice}
        {dropped !== undefined && (
          <>
            {tx("list.dropped", { name: dropped.made.name })}{" "}
            <Button
              id="pvp-deshacer"
              size="sm"
              onClick={() => {
                keepCreation(dropped);
                setDropped(undefined);
                refresh();
              }}
            >
              {tx("list.undo")}
            </Button>
          </>
        )}
      </p>
      <div className={s.columns}>
        <div className={s.side}>
          <Panel
            title={tx("list")}
            meta={String(list.length)}
            actions={
              <Button id="pvp-nueva" size="sm" onClick={() => open(fresh(list))}>
                {tx("list.new")}
              </Button>
            }
          >
            {list.length === 0 && <p className={s.hint}>{tx("list.empty")}</p>}
            <ul className={s.list} id="pvp-lista">
              {list.map((k) => (
                <KeptRow
                  key={k.id}
                  kept={k}
                  onEdit={() => open({ id: k.id, draft: k.made, isNew: false })}
                  onCopy={() =>
                    open({
                      id: newId(),
                      isNew: true,
                      draft: { ...k.made, name: nextName(list, tx("word")) },
                    })
                  }
                  onDrop={() => {
                    dropCreation(k.id);
                    setNotice("");
                    setDropped(k);
                    refresh();
                  }}
                />
              ))}
            </ul>
          </Panel>
          <ImportCode
            ctx={ctx}
            list={list}
            onRead={(made) => {
              if (!keepCreation({ id: newId(), made })) setNotice(tx("form.unsaved"));
              refresh();
            }}
          />
        </div>
        <CreationForm
          key={editing.id}
          ctx={ctx}
          title={editing.isNew ? tx("form.new") : tx("form.edit", { name: editing.draft.name })}
          first={editing.draft}
          onSave={(made) => {
            setDropped(undefined);
            save({ id: editing.id, made });
          }}
        />
      </div>
    </main>
  );
}

function KeptRow({
  kept,
  onEdit,
  onCopy,
  onDrop,
}: {
  kept: Kept;
  onEdit: () => void;
  onCopy: () => void;
  onDrop: () => void;
}) {
  const { made } = kept;
  const [code, setCode] = useState<"copied" | "shown">();
  return (
    <li className={s.kept} data-creada={kept.id}>
      <b>{made.name}</b>
      <p className={s.hint}>
        {tx("list.line", {
          base: nameOf(made.falconessId),
          position: positionName(made.position),
          a: nameOf(made.parents[0].falconessId),
          b: nameOf(made.parents[1].falconessId),
        })}
      </p>
      <p className={s.numbers}>
        {STAT_NAMES.map((k) => `${ui(`ui.stat.abbr.${k}`)} ${made.stats[k]}`).join(" · ")}
      </p>
      <div className={s.actions}>
        <Button size="sm" data-accion="editar" onClick={onEdit}>
          {tx("list.edit")}
        </Button>
        <Button size="sm" data-accion="duplicar" onClick={onCopy}>
          {tx("list.copy")}
        </Button>
        <Button
          size="sm"
          data-accion="codigo"
          onClick={async () =>
            setCode(
              (await copyOrSelect(creationCode(made), null)) === "copied" ? "copied" : "shown",
            )
          }
        >
          {tx(code === "copied" ? "list.code.done" : "list.code")}
        </Button>
        <Button size="sm" variant="ghost" data-accion="borrar" onClick={onDrop}>
          {tx("list.drop")}
        </Button>
      </div>
      {code === "shown" && (
        <>
          <p className={s.hint}>{tx("list.code.shown")}</p>
          <textarea readOnly rows={4} aria-label={tx("code.label")} value={creationCode(made)} />
        </>
      )}
    </li>
  );
}

function ImportCode({
  ctx,
  list,
  onRead,
}: {
  ctx: SimContext;
  list: readonly Kept[];
  onRead: (made: Kept["made"]) => void;
}) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<ReadCode>();
  const [done, setDone] = useState("");
  const read = () => {
    const r = readCreationCode(ctx, text);
    setDone("");
    setResult(r);
    if (!r.ok) return;
    const code = creationCode(r.made);
    const again = list.some((k) => creationCode(k.made) === code);
    if (!again) onRead(r.made);
    setDone(tx(again ? "code.again" : "code.done", { name: r.made.name }));
    setText("");
  };
  return (
    <Panel title={tx("code")}>
      <div className={s.stack}>
        <label htmlFor="pvp-codigo">{tx("code.label")}</label>
        <textarea
          id="pvp-codigo"
          rows={3}
          spellCheck={false}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
        />
        <Button id="pvp-importar" disabled={text.trim() === ""} onClick={read}>
          {tx("code.read")}
        </Button>
        <div role="status" id="pvp-codigo-aviso">
          {done !== "" && <p>{done}</p>}
          {result?.ok === false && (
            <p className={s.bad}>{tx(`code.${result.why}`, { ruleset: ctx.ruleset.version })}</p>
          )}
          {result?.ok === false && result.why === "rules" && (
            <ul className={s.problems}>
              {result.problems.map((p) => (
                <li key={problemText(p)}>{problemText(p)}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}

function CreationForm({
  ctx,
  title,
  first,
  onSave,
}: {
  ctx: SimContext;
  title: string;
  first: CreationDraft;
  onSave: (made: Kept["made"]) => void;
}) {
  const [draft, setDraft] = useState(first);
  // what each stat's field says, so a wrong value stays on screen as typed
  const [typed, setTyped] = useState<Readonly<Record<string, string>>>(() =>
    Object.fromEntries(STAT_NAMES.map((k) => [k, String(first.stats[k])])),
  );
  const [kept] = useState(() => readHeritableBoxes());
  const test = useMemo(() => testBoxes(ctx), [ctx]);
  const set = (patch: Partial<CreationDraft>) => setDraft((d) => ({ ...d, ...patch }));
  // the letters follow the boxes and the luck: the ones drawn, then hers to change
  const breed = (patch: Partial<CreationDraft>) =>
    setDraft((d) => {
      const next = { ...d, ...patch };
      return { ...next, letters: drawnLetters(ctx, next) };
    });

  const result = finish(ctx, draft);
  const parents = draft.parents.filter((p): p is BlackBox => p !== null);
  const allowed = kinProblems(draft.falconessId, parents).length === 0 ? parents : [];
  const bred = { ...draft, parents: allowed };
  const season = seasonOf(ctx, bred);
  const given = inheritanceOf(ctx, {
    ...bred,
    stats: Object.fromEntries(
      STAT_NAMES.map((k) => [k, Number.isFinite(draft.stats[k]) ? draft.stats[k] : 1]),
    ) as CreationDraft["stats"],
  });
  const letters = letterChoices(ctx, draft.falconessId, allowed);
  const choices = skillChoices(ctx, season);
  // one the boxes no longer bring stays in sight, to be taken out by hand
  const stray = draft.skills.filter((id) => choices.every((c) => c.id !== id));
  const max = skillLimit(ctx, season);
  const caps = ctx.ruleset.season.statCapByDifficulty;
  const weeks = given.weeks.map((w) => `S${w.turn}`).join(", ");
  const setParent = (i: 0 | 1, b: BlackBox | null) =>
    breed({ parents: i === 0 ? [b, draft.parents[1]] : [draft.parents[0], b] });

  return (
    <Panel title={title} id="pvp-form">
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (result.ok) onSave(result.made);
        }}
      >
        <div className={s.pair}>
          <div className={s.stack}>
            <label htmlFor="pvp-nombre">{tx("name")}</label>
            <input
              id="pvp-nombre"
              type="text"
              maxLength={MAX_NAME}
              autoComplete="off"
              value={draft.name}
              onChange={(e) => set({ name: e.currentTarget.value })}
            />
          </div>
          <div className={s.stack}>
            <label htmlFor="pvp-base">{tx("base")}</label>
            <select
              id="pvp-base"
              value={draft.falconessId}
              onChange={(e) => {
                const f = newDraft(ctx, e.currentTarget.value, draft.name, draft.seed);
                breed({
                  falconessId: f.falconessId,
                  frameId: f.frameId,
                  position: f.position,
                  skills: f.skills,
                });
              }}
            >
              {[...ctx.content.falconess.keys()].map((id) => (
                <option key={id} value={id}>
                  {nameOf(id)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <section aria-labelledby="pvp-padres">
          <h3 id="pvp-padres">{tx("parents")}</h3>
          <div className={s.pair}>
            {([0, 1] as const).map((i) => (
              <ParentPicker
                key={i}
                ctx={ctx}
                n={i === 0 ? 1 : 2}
                value={draft.parents[i]}
                onChange={(b) => setParent(i, b)}
                kept={kept}
                test={test}
                avoid={[draft.falconessId, draft.parents[i === 0 ? 1 : 0]?.falconessId ?? ""]}
              />
            ))}
          </div>
          <div className={s.luck}>
            <span>
              {tx("luck")}: <b id="pvp-suerte">{draft.seed}</b>
            </span>
            <Button id="pvp-otra-suerte" size="sm" onClick={() => breed({ seed: randomSeed() })}>
              {tx("luck.other")}
            </Button>
          </div>
          <p className={s.hint}>{tx("luck.note", { weeks })}</p>
        </section>

        <section aria-labelledby="pvp-stats">
          <h3 id="pvp-stats">{tx("stats")}</h3>
          <p className={s.hint}>
            {tx("stats.note", { ...STAT_RANGE, normal: caps?.normal ?? STAT_RANGE.max })}
          </p>
          {STAT_NAMES.map((k) => {
            const text = typed[k] ?? "";
            const bad =
              !result.ok && result.problems.some((p) => p.kind === "stat" && p.stat === k);
            const id = `pvp-stat-${k}`;
            return (
              <div className={s.stat} key={k}>
                <label htmlFor={id}>{statName(k)}</label>
                <input
                  id={id}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={bad}
                  aria-describedby={`${id}-da`}
                  value={text}
                  onChange={(e) => {
                    const v = e.currentTarget.value;
                    setTyped((t) => ({ ...t, [k]: v }));
                    set({
                      stats: { ...draft.stats, [k]: v.trim() === "" ? Number.NaN : Number(v) },
                    });
                  }}
                />
                <p id={`${id}-da`} className={bad ? s.bad : s.numbers}>
                  {bad
                    ? tx(text.trim() === "" ? "stats.empty" : "stats.bad", {
                        value: text,
                        ...STAT_RANGE,
                      })
                    : [
                        ...(given.start[k] > 0 ? [tx("stats.start", { n: given.start[k] })] : []),
                        ...given.weeks
                          .filter((w) => w.gain[k] > 0)
                          .map((w) => tx("stats.week", { turn: w.turn, n: w.gain[k] })),
                        tx("stats.final", { n: given.final[k] }),
                      ].join(" · ")}
                  {!bad && given.lost[k] > 0 && (
                    <b className={s.bad}>
                      {" "}
                      {tx("stats.lost", { n: given.lost[k], max: STAT_RANGE.max })}
                    </b>
                  )}
                </p>
              </div>
            );
          })}
        </section>

        <div className={s.pair}>
          <section aria-labelledby="pvp-letras">
            <h3 id="pvp-letras">{tx("letters")}</h3>
            <p className={s.hint}>{tx("letters.note")}</p>
            <div className={s.letters}>
              {POSITIONS.map((p) => {
                const here = draft.letters[p];
                const open: Aptitude[] = letters[p].includes(here)
                  ? letters[p]
                  : [here, ...letters[p]];
                return (
                  <label key={p} htmlFor={`pvp-letra-${p}`}>
                    {positionName(p)}
                    <select
                      id={`pvp-letra-${p}`}
                      value={here}
                      disabled={open.length === 1}
                      onChange={(e) => {
                        const letter = open.find((l) => l === e.currentTarget.value);
                        if (letter !== undefined)
                          set({ letters: { ...draft.letters, [p]: letter } });
                      }}
                    >
                      {open.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </section>
          <section aria-labelledby="pvp-distancias">
            <h3 id="pvp-distancias">{tx("distances")}</h3>
            <p className={s.hint}>{tx("distances.note")}</p>
            <p className={s.numbers} id="pvp-distancias-letras">
              {DISTANCES.map(
                (d) => `${ui(`ui.flight.distance.${d}`)} ${season.distanceAptitude?.[d] ?? "–"}`,
              ).join(" · ")}
            </p>
          </section>
        </div>

        <div className={s.pair}>
          <div className={s.stack}>
            <label htmlFor="pvp-posicion">{tx("position")}</label>
            <select
              id="pvp-posicion"
              value={draft.position}
              onChange={(e) => {
                const position = POSITIONS.find((p) => p === e.currentTarget.value);
                if (position !== undefined) set({ position });
              }}
            >
              {POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {positionName(p)} ({draft.letters[p]})
                </option>
              ))}
            </select>
          </div>
          <div className={s.stack}>
            <label htmlFor="pvp-alas">{tx("wings")}</label>
            <select
              id="pvp-alas"
              value={draft.frameId}
              onChange={(e) => set({ frameId: e.currentTarget.value })}
            >
              {frameChoices(ctx.content, draft.falconessId).map((id) => (
                <option key={id} value={id}>
                  {gameTextOr(`frame.${id}`, id)} ·{" "}
                  {gameText(`style.${ctx.content.getFrame(id).style}`)}
                </option>
              ))}
            </select>
            <p className={s.hint}>{tx("wings.note", { ruleset: ctx.ruleset.version })}</p>
          </div>
        </div>

        <section aria-labelledby="pvp-habilidades">
          <h3 id="pvp-habilidades">
            {tx("skills")}{" "}
            <span className={s.numbers} id="pvp-habilidades-cuenta">
              {tx("skills.count", { n: draft.skills.length, max })}
            </span>
          </h3>
          <p className={s.hint}>{tx("skills.note")}</p>
          {draft.wideRepertoire && (
            <p className={s.hint} id="pvp-amplio">
              {tx("skills.wide", {
                pct: (widePm(ctx.ruleset, draft.skills.length) - 1000) / 10,
              })}
            </p>
          )}
          <div className={s.skills}>
            {[
              ...choices,
              ...stray.map((id) => ({
                id,
                own: false,
                inherited: false,
                rival: false,
                white: undefined,
              })),
            ].map((c) => {
              const on = draft.skills.includes(c.id);
              const next = toggleSkill(ctx, draft.skills, c.id);
              const fixed = c.own && on;
              const tags = [
                ...(c.own ? [tx("skills.own")] : []),
                ...(c.white !== undefined ? [tx("skills.gold")] : []),
                ...(c.inherited ? [tx("skills.inherited")] : []),
                ...(c.rival ? [tx("skills.rival")] : []),
              ];
              return (
                <label key={c.id} htmlFor={`pvp-habilidad-${c.id}`} className={s.skill}>
                  <input
                    id={`pvp-habilidad-${c.id}`}
                    type="checkbox"
                    checked={on}
                    disabled={fixed || (!on && next.length > max)}
                    onChange={() => {
                      // a gold taken off gives its own white back, if she always knows it
                      const lost = on
                        ? ownSkills(season).filter((id) => id === c.white && !next.includes(id))
                        : [];
                      set({ skills: [...next, ...lost] });
                    }}
                  />
                  <span>
                    <b>{skillName(c.id)}</b>
                    {tags.length > 0 && <i> {tags.join(" · ")}</i>}
                    <small>{gameBrief(`skill.${c.id}`)}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        <div className={s.save}>
          {!result.ok && (
            <div id="pvp-problemas">
              <p>{tx("problems")}</p>
              <ul className={s.problems}>
                {result.problems.map((p) => (
                  <li key={problemText(p)}>{problemText(p)}</li>
                ))}
              </ul>
            </div>
          )}
          <Button id="pvp-guardar" submit variant="primary" size="lg" disabled={!result.ok}>
            {tx("form.save")}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
