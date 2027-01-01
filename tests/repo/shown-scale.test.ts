import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Every metre, km/h, m/s and m/s² a player reads goes through `apps/web/src/text/shown.ts`
 * (ADR-0058). This test reads the source of the web app and fails when a file turns an engine
 * distance or speed into a shown number by itself: with the helper skipped in one place, the day the
 * scale changes that place would say something else than the rest of the screen.
 */
const WEB_SRC = join(process.cwd(), "apps/web/src");
const HELPER = "text/shown.ts";
const HELPERS = new Set(["toShown", "metres", "wholeMetres", "mps", "kmh"]);

/** Functions whose result is read by a player. */
const FORMATTERS = new Set([
  ...["formatFixed", "formatInt", "formatSigned", "formatDecimal", "formatSignedDecimal"],
  ...["num", "String", "round", "floor", "ceil", "trunc"],
  ...["toFixed", "toLocaleString", "toString", "format"],
]);
/** Functions that give back a distance when they take one. */
const ARITHMETIC = new Set(["abs", "min", "max", "round", "floor", "ceil", "trunc", "Number"]);
/** Functions that fill the `{placeholders}` of a text. */
const TEXT = new Set(["ui", "uiAt", "uiPlural", "uiCount", "tx"]);
/** What carries an engine distance or speed: the log's units, or a length in engine metres. */
const ENGINE_NAME = /(?:^mm|^mms|Mm|Mms|Mms2)$|^(?:lengthM|leftM|metres|metresHalf|untilMeters)$/;
const ENGINE_CALL = new Set(["positionAt", "speedAt", "courseLength"]);
const UNIT_AFTER = /^(?:<\/b>)?[ \u00a0\u202f]?(?:m\/s²?|km\/h|m)(?![\p{L}\d])/u;

/** The drawing works in engine metres: these expressions place things, no player reads them. */
const DRAWING: Readonly<Record<string, readonly string[]>> = {
  "race/flight/first-person.ts": [
    "s.startMm / 1000",
    "s.endMm / 1000",
    "this.#m.finalStartMm / 1000",
    "this.#m.lengthMm / 1000",
    "Math.floor((mMid - lengthM + 1.5) / 0.75)",
  ],
  "race/flight/stage.ts": [
    "positionAt(t, row) / 1000",
    "speedAt(t, row) / 1000",
    "s.startMm / 1000",
    "s.endMm / 1000",
    "Math.floor(Math.max(a, m0) / 7)",
    "Math.ceil(Math.max(a, m0) / 4)",
    "Math.ceil(Math.max(a, m0) / 5)",
    "this.#m.finalStartMm / 1000",
    "this.#m.lengthMm / 1000",
    "e.posMm / 1000",
    "nx.posMm / 1000",
    // the side camera frames her by her engine speed (ADR-0058, «Lo que no cambia»)
    "speedAt(her, st.row) / 1000",
    "(speedAt(her, st.row) / 1000) * 3.6",
    // the length of a flame, not a speed
    "3.6 * u",
  ],
};

/** Placeholders of each text that are followed by a unit: `{at} m` gives `at`. */
type Units = ReadonlyMap<string, ReadonlySet<string>>;

function unitsOf(texts: Readonly<Record<string, string>>): Units {
  const out = new Map<string, Set<string>>();
  for (const [key, text] of Object.entries(texts))
    for (const m of text.matchAll(/\{(\w+)\}/g))
      if (UNIT_AFTER.test(text.slice((m.index ?? 0) + m[0].length)))
        out.set(key, (out.get(key) ?? new Set()).add(m[1] ?? ""));
  return out;
}

/** Every shown number of `source` that does not go through the helper, as "line: why: code". */
function problems(
  source: string,
  units: Units,
  drawing: readonly string[] = [],
  used = new Set<string>(),
): string[] {
  const file = ts.createSourceFile(
    "x.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const out: string[] = [];
  /** Constants and parameters by name, with the node that holds them (a parameter has no value). */
  const declared = new Map<string, { scope: ts.Node; value: ts.Expression | undefined }[]>();
  const each = (node: ts.Node, f: (n: ts.Node) => void): void => {
    f(node);
    node.forEachChild((c) => each(c, f));
  };
  const some = (node: ts.Node, f: (n: ts.Node) => boolean): boolean =>
    f(node) || (ts.forEachChild(node, (c) => some(c, f) || undefined) ?? false);

  const isScope = (n: ts.Node) =>
    ts.isSourceFile(n) ||
    ts.isBlock(n) ||
    ts.isFunctionLike(n) ||
    ts.isCaseBlock(n) ||
    ts.isForStatement(n) ||
    ts.isForOfStatement(n);
  /** The value of the constant an identifier names, in the nearest scope that declares it. */
  const constantOf = (id: ts.Identifier): ts.Expression | undefined => {
    for (let at: ts.Node | undefined = id.parent; at; at = at.parent) {
      const here = declared.get(id.text)?.find((d) => d.scope === at);
      if (here) return here.value;
    }
    return undefined;
  };

  each(file, (n) => {
    if (!ts.isVariableDeclaration(n) && !ts.isParameter(n) && !ts.isBindingElement(n)) return;
    if (!ts.isIdentifier(n.name)) return;
    let scope: ts.Node = n.parent;
    while (!isScope(scope)) scope = scope.parent;
    const value = ts.isVariableDeclaration(n) ? n.initializer : undefined;
    declared.set(n.name.text, [...(declared.get(n.name.text) ?? []), { scope, value }]);
  });

  const text = (n: ts.Node) => n.getText(file).replace(/\s+/g, " ");
  const calleeName = (n: ts.CallExpression): string =>
    ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : text(n.expression);
  /** A call to the helper itself, not to something of this file with the same name. */
  const isHelper = (n: ts.Node): boolean =>
    ts.isCallExpression(n) &&
    ts.isIdentifier(n.expression) &&
    HELPERS.has(n.expression.text) &&
    !declared.has(n.expression.text);

  /** It went through the helper here, or in the constant or local function it names. */
  const isShown = (e: ts.Node, depth = 0): boolean => {
    if (ts.isConditionalExpression(e))
      return isShown(e.whenTrue, depth) && isShown(e.whenFalse, depth);
    return some(e, (n) => {
      if (isHelper(n)) return true;
      if (!ts.isIdentifier(n) || depth > 2) return false;
      const value = constantOf(n);
      return value !== undefined && isShown(value, depth + 1);
    });
  };
  /** It carries an engine distance or speed that the helper has not turned yet. */
  const isEngine = (e: ts.Node, depth = 0): boolean => {
    if (isHelper(e)) return false;
    if (ts.isCallExpression(e)) {
      const name = calleeName(e);
      if (ENGINE_CALL.has(name)) return true;
      // any other function words or draws it, and is read on its own
      return ARITHMETIC.has(name) && e.arguments.some((a) => isEngine(a, depth));
    }
    if (ts.isIdentifier(e)) {
      if (ENGINE_NAME.test(e.text)) return true;
      const value = depth > 2 ? undefined : constantOf(e);
      return value !== undefined && isNumber(value) && isEngine(value, depth + 1);
    }
    // an object, a list or a function that holds one somewhere is not a number
    if (ts.isFunctionLike(e) || ts.isObjectLiteralExpression(e) || ts.isJsxElement(e)) return false;
    // a test on a distance says which text, not which number
    if (ts.isConditionalExpression(e))
      return isEngine(e.whenTrue, depth) || isEngine(e.whenFalse, depth);
    if (ts.isPropertyAccessExpression(e)) return ENGINE_NAME.test(e.name.text);
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)
      return isEngine(e.right, depth);
    return ts.forEachChild(e, (c) => isEngine(c, depth) || undefined) ?? false;
  };
  const isNumber = (e: ts.Expression): boolean =>
    ts.isBinaryExpression(e) ||
    ts.isParenthesizedExpression(e) ||
    ts.isPropertyAccessExpression(e) ||
    ts.isCallExpression(e);

  const flag = (n: ts.Node, why: string) => {
    const code = text(n);
    if (drawing.includes(code)) {
      used.add(code);
      return;
    }
    const line = file.getLineAndCharacterOfPosition(n.getStart(file)).line + 1;
    out.push(`${line}: ${why}: ${code}`);
  };

  /** The placeholders with a unit that a key, or any key of a built one, can have. */
  const unitNames = (key: ts.Expression): ReadonlySet<string> => {
    const names = new Set<string>();
    const add = (re: RegExp) => {
      for (const [k, v] of units) if (re.test(k)) for (const name of v) names.add(name);
    };
    const quoted = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const read = (e: ts.Expression): void => {
      if (ts.isConditionalExpression(e)) {
        read(e.whenTrue);
        read(e.whenFalse);
      } else if (ts.isStringLiteralLike(e)) add(new RegExp(`^${quoted(e.text)}(\\..+)?$`));
      else if (ts.isTemplateExpression(e))
        add(
          new RegExp(
            `^${quoted(e.head.text)}${e.templateSpans.map((s) => `.+${quoted(s.literal.text)}`).join("")}(\\..+)?$`,
          ),
        );
    };
    read(key);
    return names;
  };
  const initializer = (p: ts.ObjectLiteralElementLike): ts.Expression | undefined =>
    ts.isPropertyAssignment(p)
      ? p.initializer
      : ts.isShorthandPropertyAssignment(p)
        ? p.name
        : undefined;
  const checkVars = (vars: ts.ObjectLiteralExpression, withUnit: ReadonlySet<string>) => {
    for (const p of vars.properties) {
      const value = initializer(p);
      if (value === undefined || p.name === undefined) continue;
      if (withUnit.has(text(p.name)) && !isShown(value)) flag(value, "a text with a unit");
      else if (isEngine(value)) flag(value, "an engine value in a text");
    }
  };

  each(file, (n) => {
    if (ts.isNumericLiteral(n) && n.text === "3.6") flag(n.parent, "km/h made here");
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.kind;
      const right = ts.isNumericLiteral(n.right) ? n.right.text : "";
      if (op === ts.SyntaxKind.SlashToken && right === "1000" && isEngine(n.left))
        flag(n, "metres made here");
      if (
        op === ts.SyntaxKind.PlusToken &&
        ts.isStringLiteralLike(n.right) &&
        UNIT_AFTER.test(n.right.text) &&
        !isShown(n.left)
      )
        flag(n, "a number with its unit");
    }
    if (ts.isTemplateExpression(n))
      for (const s of n.templateSpans)
        if (UNIT_AFTER.test(s.literal.text) && !isShown(s.expression))
          flag(s.expression, "a number with its unit");
    if (ts.isCallExpression(n)) {
      const name = calleeName(n);
      if (FORMATTERS.has(name) && n.arguments.some((a) => isEngine(a)))
        flag(n, "an engine value formatted here");
      const key = n.arguments[0];
      if (TEXT.has(name) && key)
        for (const a of n.arguments.slice(1))
          if (ts.isObjectLiteralExpression(a)) checkVars(a, unitNames(key));
    }
    // texts worded later: `{ key, vars }` of the advice
    if (
      ts.isPropertyAssignment(n) &&
      text(n.name) === "vars" &&
      ts.isObjectLiteralExpression(n.initializer)
    )
      checkVars(n.initializer, new Set());
    if (ts.isPropertyAssignment(n) && text(n.name) === "kmh" && !isShown(n.initializer))
      flag(n.initializer, "km/h made here");
    if (
      ts.isBinaryExpression(n) &&
      n.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isPropertyAccessExpression(n.left) &&
      n.left.name.text === "kmh" &&
      !isShown(n.right)
    )
      flag(n, "km/h made here");
    // the visor of `@falconess/race-view` comes rounded, in engine km/h
    if (
      ts.isPropertyAccessExpression(n) &&
      n.name.text === "kmh" &&
      !(ts.isBinaryExpression(n.parent) && n.parent.left === n)
    )
      flag(n, "km/h rounded elsewhere");
    if (
      ts.isJsxExpression(n) &&
      n.expression &&
      (ts.isJsxElement(n.parent) || ts.isJsxFragment(n.parent))
    ) {
      const next = n.parent.children[n.parent.children.indexOf(n) + 1];
      if (next && ts.isJsxText(next) && UNIT_AFTER.test(next.text) && !isShown(n.expression))
        flag(n.expression, "a number with its unit");
      else if (isEngine(n.expression)) flag(n.expression, "an engine value on the page");
    }
  });
  return [...new Set(out)];
}

function webFiles(): string[] {
  return readdirSync(WEB_SRC, { recursive: true, encoding: "utf8" })
    .filter(
      (f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.split(sep).includes("testing"),
    )
    .map((f) => relative(WEB_SRC, join(WEB_SRC, f)).split(sep).join("/"))
    .filter((f) => f !== HELPER)
    .sort();
}

const json = (path: string) => JSON.parse(readFileSync(join(process.cwd(), path), "utf8"));
const TEXTS: Readonly<Record<string, string>> = json("packages/content/text/es.json");
const UNITS = unitsOf(TEXTS);

describe("shown scale (ADR-0058)", () => {
  it("reads the units of the texts", () => {
    expect(unitsOf({ a: "de {x} a <b>{y} km/h</b>", b: "{n} metas", c: "+{v} m/s²" })).toEqual(
      new Map([
        ["a", new Set(["y"])],
        ["c", new Set(["v"])],
      ]),
    );
    expect(UNITS.get("ui.position.race")).toEqual(new Set(["m"]));
    expect(UNITS.size).toBeGreaterThan(40);
  });

  it("both languages put a unit after the same placeholders", () => {
    expect([...unitsOf(json("packages/content/text/en.json"))].sort()).toEqual([...UNITS].sort());
  });

  it("no file of the web app makes a shown distance or speed by itself", () => {
    const bad: string[] = [];
    const unused: string[] = [];
    const files = webFiles();
    expect(files).toContain("race/flight/stage.ts");
    for (const f of files) {
      const used = new Set<string>();
      const drawing = DRAWING[f] ?? [];
      for (const p of problems(readFileSync(join(WEB_SRC, f), "utf8"), UNITS, drawing, used))
        bad.push(`${f}:${p}`);
      unused.push(...drawing.filter((d) => !used.has(d)).map((d) => `${f}: ${d}`));
    }
    expect(bad).toEqual([]);
    expect(unused, "drop from DRAWING what the code no longer says").toEqual([]);
  });

  it.each([
    ["ui('ui.position.race', { m: Math.round(d.lengthMm / 1000) })"],
    ["ui('ui.position.race', { m: view.size })"],
    ["const total = courseLength(c); ui('ui.course.strip', { meters: total })"],
    [`ui(\`ui.flight.ov.\${id}\`, { kmh: Math.round(v) })`],
    ["uiPlural('ui.race.sink.landings', n, { loss: formatFixed(sink.lossMms, 1000, 2) })"],
    ["const t = { key: 'ui.advice.why.heatCapped', vars: { at: formatInt(e.atMm / 1000) } }"],
    [`const s = \`\${fast(e)} km/h\``],
    ["const s = n.toFixed(1) + ' m'"],
    ["const s = formatFixed(mm, 1000, 1)"],
    [`const s = ok ? \`\${metres(mm)} m\` : \`\${far} m\``],
    ["const left = model.lengthMm - x; const s = Math.round(left / 1000)"],
    ["const s = <small>{card.size} m · {place}</small>"],
    ["const s = <b>{v.kmh}</b>"],
    ["const s = <b>{card.lengthM}</b>"],
    ["const s = num(r.metres, 1, true)"],
    ["Object.assign(v, { kmh: fast })"],
    ["v.kmh = e.speed * 4"],
    ["const s = e.speed * 3.6"],
    ["const kmh = (v) => v * 4; ui('ui.flight.cap.dive', { kmh: kmh(e.vMms) })"],
  ])("finds %s", (code) => {
    expect(problems(code, UNITS)).not.toEqual([]);
  });

  it.each([
    ["ui('ui.position.race', { m: wholeMetres(d.lengthMm) })"],
    ["const m = toShown(courseLength(c)); ui('ui.course.strip', { meters: m })"],
    ["const m1 = (mm) => metres(mm, 1); ui('ui.flight.gap', { m: m1(x) })"],
    [`const s = \`\${mps(dv)} m/s\``],
    ["const s = <small>{toShown(card.lengthM)} m · {place}</small>"],
    ["const s = <b>{kmh(speedAt(t, row))}</b>"],
    [`const s = \`\${n} metas\``],
    ["const pin = { posMm: l.posMm }"],
  ])("lets %s pass", (code) => {
    expect(problems(code, UNITS)).toEqual([]);
  });
});
