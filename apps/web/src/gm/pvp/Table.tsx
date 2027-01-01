import type { RaceLabels } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { CURRENT_RULESET } from "@falconess/sim";
import { useEffect, useMemo, useState } from "react";
import { copyOrSelect } from "../../app/copy";
import { simContext } from "../../content/load";
import { pageLabels, Replay } from "../../race/RaceReplay";
import { metres } from "../../race/words";
import { locale } from "../../text/lang";
import { toShown } from "../../text/shown";
import { gameText } from "../../text/ui";
import { Button } from "../../ui/Button";
import { Panel } from "../../ui/Panel";
import { Table as DataTable } from "../../ui/Table";
import page from "./Creator.module.css";
import { type ReadRace, raceCode, readRaceCode } from "./code";
import { type Creation, problemsOf } from "./creation";
import { type Kept, readCreations } from "./store";
import s from "./Table.module.css";
import {
  type RaceSetup,
  raceRunner,
  raceSetup,
  runnerOf,
  runRace,
  SEATS,
  SEEDS,
  type SeatResult,
  seatNames,
  seatOn,
  type TableSetup,
  totals,
} from "./table";
import { nameOf, positionName, tx } from "./text";

/** How long the races hold the page before it draws again. */
const SLICE_MS = 24;

type Shown = {
  readonly table: TableSetup;
  readonly names: readonly string[];
  readonly n: number;
};

const num = (v: number, digits: number, signed = false) =>
  new Intl.NumberFormat(locale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(v);
const pct = (v: number) => num(v * 100, 1);

/** `text` as a whole number inside the range, or nothing. */
function whole(text: string, min: number, max: number): number | undefined {
  const v = text.trim() === "" ? Number.NaN : Number(text);
  return Number.isInteger(v) && v >= min && v <= max ? v : undefined;
}

/** The race table (owner 2026-12-26): eight made by hand, a course, many seeds, and one race to watch. */
export function RaceTable() {
  const ctx = useMemo(() => simContext(CURRENT_RULESET.version), []);
  const [list] = useState<readonly Kept[]>(() => readCreations());
  // one the rules of today no longer take is on the list, but cannot be seated
  const able = useMemo(
    () =>
      list.filter(
        (k) =>
          k.made.rulesetVersion === ctx.ruleset.version && problemsOf(ctx, k.made).length === 0,
      ),
    [ctx, list],
  );
  const courses = useMemo(() => [...ctx.content.courses.values()], [ctx]);
  const [seats, setSeats] = useState<readonly string[]>(() =>
    Array.from({ length: SEATS }, (_, i) => able[i]?.id ?? ""),
  );
  const [courseId, setCourseId] = useState(() => courses[0]?.id ?? "");
  const [seed, setSeed] = useState("1");
  const [count, setCount] = useState(String(SEEDS.default));
  const [shown, setShown] = useState<Shown>();

  const field = seats.flatMap((id): Creation[] => {
    const made = able.find((k) => k.id === id)?.made;
    return made === undefined ? [] : [made];
  });
  const n = whole(count, SEEDS.min, SEEDS.max);
  const ready = field.length === SEATS && n !== undefined && seed.trim() !== "";

  return (
    <main className={page.page} aria-labelledby="pvp-titulo">
      <header className={page.head}>
        <nav className={s.nav}>
          <a className={page.back} href="#juego">
            {tx("back")}
          </a>
          <a className={page.back} href="#creador" id="pvp-ir-creador">
            {tx("title")}
          </a>
        </nav>
        <h1 id="pvp-titulo">{tx("table.title")}</h1>
        <p>{tx("table.lead", { ruleset: ctx.ruleset.version })}</p>
      </header>
      <div className={s.board}>
        <Panel title={tx("table.setup")}>
          <form
            className={page.stack}
            onSubmit={(e) => {
              e.preventDefault();
              if (!ready || n === undefined) return;
              setShown({
                table: { seats: field, courseId, seed: seed.trim() },
                names: seatNames(field),
                n,
              });
            }}
          >
            {able.length === 0 && <p className={page.bad}>{tx("table.none")}</p>}
            {seats.map((id, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a seat is its number
              <div className={s.seat} key={i}>
                <label htmlFor={`pvp-lugar-${i + 1}`}>{i + 1}</label>
                <select
                  id={`pvp-lugar-${i + 1}`}
                  value={id}
                  onChange={(e) => {
                    const v = e.currentTarget.value;
                    setSeats((all) => all.map((x, j) => (j === i ? v : x)));
                  }}
                >
                  <option value="">{tx("table.seat.none")}</option>
                  {list.map((k) => (
                    <option key={k.id} value={k.id} disabled={!able.includes(k)}>
                      {tx(able.includes(k) ? "table.seat" : "table.seat.old", {
                        name: k.made.name,
                        base: nameOf(k.made.falconessId),
                        position: positionName(k.made.position),
                      })}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <Button
              id="pvp-iguales"
              size="sm"
              disabled={seats[0] === ""}
              onClick={() => setSeats((all) => all.map(() => all[0] ?? ""))}
            >
              {tx("table.same")}
            </Button>
            <label htmlFor="pvp-pista">{tx("table.course")}</label>
            <select
              id="pvp-pista"
              value={courseId}
              onChange={(e) => setCourseId(e.currentTarget.value)}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {`${gameText(c.textKey)} · ${metres(c.segments.reduce((a, g) => a + g.length * 1000, 0))} m`}
                </option>
              ))}
            </select>
            <div className={s.two}>
              <div className={page.stack}>
                <label htmlFor="pvp-semillas">{tx("table.count")}</label>
                <input
                  id="pvp-semillas"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={n === undefined}
                  value={count}
                  onChange={(e) => setCount(e.currentTarget.value)}
                />
              </div>
              <div className={page.stack}>
                <label htmlFor="pvp-semilla">{tx("table.seed")}</label>
                <input
                  id="pvp-semilla"
                  type="text"
                  maxLength={40}
                  autoComplete="off"
                  value={seed}
                  onChange={(e) => setSeed(e.currentTarget.value)}
                />
              </div>
            </div>
            <p className={n === undefined ? page.bad : page.hint}>
              {tx("table.count.note", SEEDS)}
            </p>
            <Button id="pvp-correr" submit variant="primary" disabled={!ready}>
              {tx("table.run")}
            </Button>
          </form>
        </Panel>
        <div className={s.results}>
          {shown === undefined ? (
            <p className={page.hint}>{tx("table.wait")}</p>
          ) : (
            <Outcome key={JSON.stringify(shown)} shown={shown} />
          )}
          <RaceByCode />
        </div>
      </div>
    </main>
  );
}

/** The races of one table, run a slice at a time so the page stays awake, and one to watch. */
function Outcome({ shown }: { shown: Shown }) {
  const { table, names, n } = shown;
  const ctx = useMemo(() => simContext(CURRENT_RULESET.version), []);
  const [races, setRaces] = useState<readonly (readonly SeatResult[])[]>([]);
  useEffect(() => {
    const race = raceRunner(ctx, table);
    const done: SeatResult[][] = [];
    let timer = 0;
    const slice = () => {
      const until = performance.now() + SLICE_MS;
      do done.push(race(done.length));
      while (done.length < n && performance.now() < until);
      setRaces([...done]);
      if (done.length < n) timer = window.setTimeout(slice, 0);
    };
    timer = window.setTimeout(slice, 0);
    return () => window.clearTimeout(timer);
  }, [ctx, table, n]);

  const ended = races.length === n;
  const rows = totals(races).sort((a, b) => b.wins - a.wins || a.place - b.place);
  const course = pageLabels().courseName(table.courseId);
  return (
    <div className={s.results}>
      <Panel
        title={tx("result")}
        meta={tx("result.meta", { course, n: races.length })}
        id="pvp-resultado"
        flush
      >
        <p className={s.progress} role="status" id="pvp-avance" data-listo={ended}>
          {tx(ended ? "result.done" : "result.running", { n: races.length, of: n })}
        </p>
        <DataTable
          dense
          caption={tx("result")}
          columns={[
            { key: "name", label: tx("result.name") },
            { key: "wins", label: tx("result.wins"), align: "end" },
            { key: "place", label: tx("result.place"), align: "end", wrap: true },
            { key: "metres", label: tx("result.metres"), align: "end", wrap: true },
          ]}
          rows={rows.map((r) => {
            const c = table.seats[r.seat];
            return {
              key: String(r.seat),
              cells: [
                <span key="n" className={s.cell} data-lugar={r.seat + 1}>
                  <b>{names[r.seat]}</b>
                  {c && <small>{`${nameOf(c.falconessId)} · ${positionName(c.position)}`}</small>}
                </span>,
                <span key="w" className={s.cell}>
                  <b>{pct(r.share)} %</b>
                  <small>{tx("result.range", { lo: pct(r.lo), hi: pct(r.hi) })}</small>
                </span>,
                num(r.place, 2),
                <span key="m" className={s.cell}>
                  {r.metres === null ? "–" : num(toShown(r.metres), 1, true)}
                  <small>
                    {r.out > 0
                      ? tx("result.out", { n: r.out })
                      : `± ${num(toShown(r.metresHalf), 1)}`}
                  </small>
                </span>,
              ],
            };
          })}
        />
        <p className={s.note}>{tx("result.note")}</p>
      </Panel>
      <OneRace shown={shown} />
    </div>
  );
}

/** A race in the game's own race view, following whoever is chosen, and its code to take away. */
function Watched({
  log,
  setup,
  lane,
  idPrefix,
}: {
  log: RaceLog;
  setup: RaceSetup;
  lane: number;
  idPrefix: string;
}) {
  const ctx = useMemo(() => simContext(CURRENT_RULESET.version), []);
  const [code, setCode] = useState<{ readonly text: string; readonly copied: boolean }>();
  const lanes = useMemo(() => seatNames(setup.field), [setup]);
  // the view follows «the player»: the engine never reads who that is
  const followed = useMemo(
    (): RaceLog => ({
      ...log,
      entries: log.entries.map((e) => ({
        ...e,
        kind: e.laneIndex === lane ? "player" : "rival",
      })),
    }),
    [log, lane],
  );
  const labels = useMemo((): RaceLabels => {
    const byRunner = new Map(lanes.map((name, i) => [runnerOf(i), name]));
    const base = pageLabels();
    return { ...base, runnerName: (e) => byRunner.get(e.runnerId) ?? base.runnerName(e) };
  }, [lanes]);
  return (
    <div className={s.replay}>
      {/* the view calls each one by her lane */}
      <ul className={s.lanes} aria-label={tx("one.lanes")} id={`${idPrefix}-carriles`}>
        {lanes.map((name, i) => (
          <li key={name}>
            <b>C{i + 1}</b> {name}
          </li>
        ))}
      </ul>
      <Button
        id={`${idPrefix}-copiar`}
        size="sm"
        onClick={async () => {
          const text = raceCode(ctx, setup);
          setCode({ text, copied: (await copyOrSelect(text, null)) === "copied" });
        }}
      >
        {tx(code?.copied ? "list.code.done" : "one.code")}
      </Button>
      {code?.copied === false && (
        <>
          <p className={page.hint}>{tx("list.code.shown")}</p>
          <textarea readOnly rows={4} aria-label={tx("code.label")} value={code.text} />
        </>
      )}
      <Replay log={followed} labels={labels} idPrefix={idPrefix} />
    </div>
  );
}

/** One race of the table. */
function OneRace({ shown }: { shown: Shown }) {
  const { table, names, n } = shown;
  const ctx = useMemo(() => simContext(CURRENT_RULESET.version), []);
  const [which, setWhich] = useState("1");
  const [seat, setSeat] = useState(0);
  const [open, setOpen] = useState<number>();
  const chosen = whole(which, 1, n);
  const race = useMemo(() => {
    if (open === undefined) return undefined;
    const setup = raceSetup(table, open);
    return { setup, log: runRace(ctx, setup), n: open };
  }, [ctx, table, open]);
  return (
    <Panel title={tx("one")} id="pvp-una">
      <form
        className={page.stack}
        onSubmit={(e) => {
          e.preventDefault();
          if (chosen !== undefined) setOpen(chosen - 1);
        }}
      >
        <div className={s.pick}>
          <div className={page.stack}>
            <label htmlFor="pvp-carrera">{tx("one.which", { n })}</label>
            <input
              id="pvp-carrera"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={chosen === undefined}
              value={which}
              onChange={(e) => setWhich(e.currentTarget.value)}
            />
          </div>
          <div className={page.stack}>
            <label htmlFor="pvp-seguir">{tx("one.follow")}</label>
            <select
              id="pvp-seguir"
              value={seat}
              onChange={(e) => setSeat(Number(e.currentTarget.value))}
            >
              {names.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <Button id="pvp-mirar" submit disabled={chosen === undefined}>
            {tx("one.watch")}
          </Button>
        </div>
      </form>
      {race && (
        <Watched
          key={race.n}
          log={race.log}
          setup={race.setup}
          lane={names.findIndex((_, i) => seatOn(race.n, i) === seat)}
          idPrefix="pvp"
        />
      )}
    </Panel>
  );
}

/** A race that came as a code from another place. */
function RaceByCode() {
  const ctx = useMemo(() => simContext(CURRENT_RULESET.version), []);
  const [text, setText] = useState("");
  const [read, setRead] = useState<ReadRace>();
  return (
    <Panel title={tx("race.code")} id="pvp-de-codigo">
      <form
        className={page.stack}
        onSubmit={(e) => {
          e.preventDefault();
          setRead(readRaceCode(ctx, text));
        }}
      >
        <label htmlFor="pvp-carrera-codigo">{tx("code.label")}</label>
        <textarea
          id="pvp-carrera-codigo"
          rows={3}
          spellCheck={false}
          value={text}
          onChange={(e) => {
            setText(e.currentTarget.value);
            setRead(undefined);
          }}
        />
        <Button id="pvp-carrera-leer" submit disabled={text.trim() === ""}>
          {tx("one.watch")}
        </Button>
        <div role="status" id="pvp-carrera-aviso">
          {read?.ok === true && <p>{tx("race.same")}</p>}
          {read?.ok === false && (
            <p className={page.bad}>{tx(`race.${read.why}`, { ruleset: ctx.ruleset.version })}</p>
          )}
        </div>
      </form>
      {read?.ok && <Watched log={read.log} setup={read.setup} lane={0} idPrefix="pvp-codigo" />}
    </Panel>
  );
}
