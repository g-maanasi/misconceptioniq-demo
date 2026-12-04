// Deterministic verification for one-variable linear equations.
// This is the source of truth for correctness. No AI output can override it.

export type Linear = { a: number; b: number; c: number; rhs: number; sol: number };
export type ErrorKind =
  | "correct"
  | "blank"
  | "no_divide"
  | "multiply"
  | "constant_sign"
  | "constant_sign_no_divide"
  | "slip"
  | "unmatched"
  | "unparsed"
  | "unsupported"
  | "partial_distribute"
  | "distribute_sign"
  | "wrong_inverse"
  | "stopped_early"
  | "both_sides"
  | "like_terms"
  | "fraction"
  | "sign"
  | "final_only"
  | "arithmetic";
export type Classification = {
  kind: ErrorKind;
  description: string;
  tag: string;
  tagLabel: string;
  line?: string;
};

export type EqKind = "one_step" | "two_step" | "distributive" | "both_sides" | "like_terms" | "multi";
export type Equation = {
  kind: EqKind;
  a: number;
  b: number;
  c: number;
  sol: number;
  fraction: boolean;
  factor?: number;
  innerA?: number;
  innerB?: number;
  rhs?: number;
};

const round = (n: number) => Math.round(n * 1000) / 1000;
const fmt = (n: number) => {
  const r = round(n);
  if (Number.isInteger(r)) return String(r);
  const den = 48;
  for (let d = 2; d <= den; d++) {
    const num = round(r * d);
    if (Math.abs(num - Math.round(num)) < 1e-6) {
      const n = Math.round(num);
      const g = gcd(Math.abs(n), d);
      return `${n / g}/${d / g}`;
    }
  }
  return String(r);
};
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
const close = (x: number, y: number) => Math.abs(x - y) < 1e-6;

const TAG: Record<ErrorKind, { tag: string; tagLabel: string }> = {
  correct: { tag: "correct", tagLabel: "Correct solution" },
  blank: { tag: "blank", tagLabel: "No answer" },
  no_divide: { tag: "inverse_operations", tagLabel: "Inverse operations when isolating x" },
  multiply: { tag: "inverse_operations", tagLabel: "Inverse operations when isolating x" },
  constant_sign: { tag: "inverse_operations", tagLabel: "Inverse operations when isolating x" },
  constant_sign_no_divide: {
    tag: "inverse_operations",
    tagLabel: "Inverse operations when isolating x",
  },
  wrong_inverse: { tag: "inverse_operations", tagLabel: "Inverse operations when isolating x" },
  stopped_early: { tag: "isolating_variable", tagLabel: "Stopping before x is isolated" },
  partial_distribute: {
    tag: "distributive_property",
    tagLabel: "Distributing to only the first term",
  },
  distribute_sign: { tag: "negative_distribution", tagLabel: "Sign error while distributing" },
  both_sides: { tag: "variables_both_sides", tagLabel: "Variables on both sides" },
  like_terms: { tag: "combining_like_terms", tagLabel: "Combining like terms" },
  fraction: { tag: "fractions", tagLabel: "Equations with fractions" },
  sign: { tag: "sign_errors", tagLabel: "Sign error" },
  slip: { tag: "arithmetic_slip", tagLabel: "Arithmetic slip" },
  arithmetic: { tag: "arithmetic_slip", tagLabel: "Arithmetic slip" },
  final_only: { tag: "show_steps", tagLabel: "Final answer without steps" },
  unmatched: { tag: "teacher_review", tagLabel: "Needs a teacher look" },
  unparsed: { tag: "teacher_review", tagLabel: "Needs a teacher look" },
  unsupported: { tag: "teacher_review", tagLabel: "Needs a teacher look" },
};

function tagged(kind: ErrorKind, description: string, line?: string): Classification {
  const meta = TAG[kind];
  return line ? { kind, description, ...meta, line } : { kind, description, ...meta };
}

export function parseLinear(prompt: string): Linear | null {
  const m = /(-?\d*)\s*x\s*([+\-−])\s*(\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)/.exec(
    prompt.replace(/−/g, "-"),
  );
  if (!m) return null;
  const a = m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
  const b = (m[2] === "+" ? 1 : -1) * Number(m[3]);
  const c = Number(m[4]);
  if (!a || !Number.isFinite(a)) return null;
  return { a, b, c, rhs: c - b, sol: (c - b) / a };
}

/** Use the original two-step checker only when the prompt really is ax ± b = c. */
function simpleLinear(prompt: string): Linear | null {
  if (/[()]/.test(prompt)) return null;
  const xs = prompt.match(/x/gi);
  if (!xs || xs.length !== 1) return null;
  return parseLinear(prompt);
}

export function readValue(answer: string): number | null {
  const s = answer.replace(/[−–—]/g, "-").replace(/\s+/g, "");
  const frac =
    /^x=(-?\d+)\/(-?\d+)$/i.exec(s) ??
    /^(-?\d+)\/(-?\d+)$/.exec(s) ??
    /^x=(-?\d+(?:\.\d+)?)$/i.exec(s) ??
    /^(-?\d+(?:\.\d+)?)$/.exec(s);
  if (!frac) return null;
  if (frac[2] !== undefined && frac[0].includes("/")) {
    const d = Number(frac[2]);
    if (!d) return null;
    return Number(frac[1]) / d;
  }
  return Number(frac[1]);
}

function num(raw: string): number | null {
  const t = raw.replace(/^\+/, "");
  const f = /^(-?\d+)\/(-?\d+)$/.exec(t);
  if (f) {
    const d = Number(f[2]);
    if (!d) return null;
    return Number(f[1]) / d;
  }
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
  return null;
}

type Lin = { a: number; b: number };

function parseExpr(input: string): Lin | null {
  let s = input.replace(/[−–—]/g, "-").replace(/\s+/g, "");
  if (!s) return null;
  for (let guard = 0; guard < 8; guard++) {
    const m = /([+-]?(?:\d+(?:\.\d+)?|\d+\/\d+)?)?\(([^()]+)\)/.exec(s);
    if (!m) break;
    const raw = m[1] ?? "";
    const coef = raw === "" || raw === "+" ? 1 : raw === "-" ? -1 : num(raw);
    const inner = parseExpr(m[2] ?? "");
    if (coef === null || !inner) return null;
    const expanded = termString({ a: inner.a * coef, b: inner.b * coef });
    s = s.slice(0, m.index) + expanded + s.slice(m.index + m[0].length);
  }
  if (/[()]/.test(s)) return null;
  const parts = s.replace(/-/g, "+-").split("+").filter((p) => p !== "" && p !== "+");
  let a = 0;
  let b = 0;
  for (const p of parts) {
    if (/x/i.test(p)) {
      const c = p.replace(/x/i, "");
      const k = c === "" || c === "+" ? 1 : c === "-" ? -1 : num(c);
      if (k === null) return null;
      a += k;
    } else {
      const k = num(p);
      if (k === null) return null;
      b += k;
    }
  }
  return { a, b };
}

function termString(t: Lin): string {
  const a = `${round(t.a)}x`;
  if (close(t.b, 0)) return a;
  return t.b > 0 ? `${a}+${round(t.b)}` : `${a}${round(t.b)}`;
}

function equationBody(prompt: string): string {
  return prompt
    .replace(/[−–—]/g, "-")
    .replace(/^[\s\S]*?\bsolve\b\s*/i, "")
    .replace(/\.\s*$/, "")
    .trim();
}

export function parseEquation(prompt: string): Equation | null {
  const body = equationBody(prompt);
  const sides = body.split("=");
  if (sides.length !== 2) return null;
  const leftSrc = sides[0] ?? "";
  const rightSrc = sides[1] ?? "";
  const left = parseExpr(leftSrc);
  const right = parseExpr(rightSrc);
  if (!left || !right) return null;
  const a = left.a - right.a;
  const c = right.b - left.b;
  if (!a || !Number.isFinite(a) || !Number.isFinite(c)) return null;
  const sol = c / a;
  const fraction = /[/]/.test(body);
  const paren = /\([^)]*x[^)]*\)/i.exec(leftSrc.replace(/\s+/g, ""));
  let factor: number | undefined;
  let innerA: number | undefined;
  let innerB: number | undefined;
  let rhs: number | undefined;
  if (paren) {
    const wrapped = /([+-]?(?:\d+(?:\.\d+)?|\d+\/\d+)?)?\(([^()]*x[^()]*)\)/i.exec(
      leftSrc.replace(/\s+/g, ""),
    );
    const inner = wrapped ? parseExpr(wrapped[2] ?? "") : null;
    const raw = wrapped?.[1] ?? "";
    const coef = raw === "" || raw === "+" ? 1 : raw === "-" ? -1 : num(raw);
    if (inner && coef !== null) {
      factor = coef;
      innerA = inner.a;
      innerB = inner.b;
      rhs = right.b;
    }
  }
  const xCount = (body.match(/x/gi) ?? []).length;
  const kind: EqKind = paren
    ? "distributive"
    : left.a !== 0 && right.a !== 0
      ? "both_sides"
      : xCount > 1
        ? "like_terms"
        : close(left.b, 0) || (close(left.a, 1) && close(right.a, 0))
          ? "one_step"
          : "two_step";
  return {
    kind: kind === "one_step" && !close(left.b, 0) && !close(Math.abs(left.a), 1) ? "two_step" : kind,
    a,
    b: -left.b,
    c: right.b - (right.a === 0 ? 0 : 0),
    sol,
    fraction,
    ...(factor !== undefined && innerA !== undefined && innerB !== undefined && rhs !== undefined
      ? { factor, innerA, innerB, rhs }
      : {}),
  };
}

type Step = { a: number; b: number; c: number; text: string };

function parseStep(line: string): Step | null {
  const cleaned = line.replace(/[−–—]/g, "-").trim();
  if (!cleaned.includes("=")) return null;
  const [l, r] = cleaned.split("=");
  const left = parseExpr(l ?? "");
  const right = parseExpr(r ?? "");
  if (!left || !right || right.a !== 0) {
    if (left && right) {
      const a = left.a - right.a;
      const c = right.b - left.b;
      if (!a) return null;
      return { a, b: 0, c, text: cleaned };
    }
    return null;
  }
  return { a: left.a, b: left.b, c: right.b, text: cleaned };
}

export function responseLines(answer: string, work = ""): string[] {
  const source = work.trim() || answer.trim();
  return source
    .split(/\n|,(?=\s*[0-9xX(−\-])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function evalExpr(expr: string, x: number): number | null {
  const cleaned = expr
    .replace(/[−–—]/g, "-")
    .replace(/x/gi, `(${x})`)
    .replace(/\s+/g, "");
  if (!cleaned || !/^[-+*/().\d]+$/.test(cleaned)) return null;
  try {
    const v = Function(`"use strict"; return (${cleaned})`)() as unknown;
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

export function firstIncorrectLine(lines: string[], x: number): string | null {
  for (const line of lines) {
    if (!line.includes("=")) continue;
    const [l, r] = line.split("=");
    const lv = evalExpr(l ?? "", x);
    const rv = evalExpr(r ?? "", x);
    if (lv === null || rv === null) continue;
    if (!close(lv, rv)) return line.trim();
  }
  return null;
}

function sameStep(step: Step, a: number, b: number, c: number) {
  return close(step.a, a) && close(step.b, b) && close(step.c, c);
}

export function solutionSteps(prompt: string): string[] | null {
  const e = parseLinear(prompt);
  if (!e) {
    const eq = parseEquation(prompt);
    if (!eq) return null;
    const start = equationBody(prompt);
    if (eq.kind === "distributive" && eq.factor !== undefined && eq.innerB !== undefined && eq.rhs !== undefined) {
      const expandedB = eq.factor * eq.innerB;
      const expandedA = eq.factor * (eq.innerA ?? 1);
      return [
        start,
        `${fmt(expandedA)}x ${expandedB >= 0 ? "+ " : "− "}${fmt(Math.abs(expandedB))} = ${fmt(eq.rhs)}  (distribute ${fmt(eq.factor)})`,
        `${fmt(expandedA)}x = ${fmt(eq.rhs - expandedB)}`,
        `x = ${fmt(eq.sol)}`,
      ];
    }
    return [start, `x = ${fmt(eq.sol)}`];
  }
  const op = e.b >= 0 ? `subtract ${e.b}` : `add ${-e.b}`;
  return [
    prompt.replace(/^Solve\s*/i, "").replace(/\.$/, ""),
    `${e.a}x = ${fmt(e.rhs)}  (${op} on both sides)`,
    `x = ${fmt(e.sol)}  (divide both sides by ${e.a})`,
  ];
}

function finalValue(answer: string, lines: string[]): number | null {
  const direct = readValue(answer);
  if (direct !== null && !answer.includes("=") && !answer.includes(",")) return direct;
  for (const line of [...lines].reverse()) {
    const v = readValue(line.replace(/^x=/i, "x="));
    if (v !== null && /x\s*=/i.test(line)) return v;
    const only = readValue(line);
    if (only !== null && !line.includes("=")) return only;
  }
  return direct;
}

function classifySimple(
  prompt: string,
  e: Linear,
  v: number | null,
  work: string,
): Classification {
  if (v === null)
    return tagged("unparsed", "The answer could not be read as a value of x.");
  const { a, b, c, rhs } = e;
  const bAbs = Math.abs(b);
  const wrongOp =
    b > 0 ? `Added ${bAbs} instead of subtracting it` : `Subtracted ${bAbs} instead of adding it`;
  if (close(v, e.sol)) return tagged("correct", "");
  if (a !== 1 && close(v, rhs))
    return tagged(
      "no_divide",
      `Removed the constant correctly (${a}x = ${fmt(rhs)}) but did not divide by the coefficient ${a}.`,
    );
  if (a !== 1 && close(v, rhs * a))
    return tagged(
      "multiply",
      `Removed the constant correctly (${a}x = ${fmt(rhs)}), then multiplied by ${a} instead of dividing.`,
    );
  if (close(v, (c + b) / a))
    return tagged(
      "constant_sign",
      `${wrongOp} (${a}x = ${fmt(c + b)}), then divided by ${a}.`,
    );
  if (a !== 1 && close(v, c + b))
    return tagged(
      "constant_sign_no_divide",
      `${wrongOp} (${a}x = ${fmt(c + b)}) and did not divide by ${a}.`,
    );
  const w = work.replace(/−/g, "-").replace(/\s+/g, "").toLowerCase();
  if (w && w.includes(`${a}x=${fmt(rhs)}`))
    return tagged(
      "slip",
      `Shown work reaches ${a}x = ${fmt(rhs)} correctly; the final value looks like a one-off arithmetic slip.`,
    );
  const key = e.sol;
  const line = firstIncorrectLine(responseLines("", work), key);
  if (line)
    return tagged(
      "unmatched",
      `Incorrect. The first line that does not check when x = ${fmt(key)} is “${line}”.`,
      line,
    );
  return tagged("unmatched", "Incorrect, but the answer does not match a recognised pattern.");
}

/** Classify a student's answer. Descriptions describe the work, never the student's thinking. */
export function classify(
  prompt: string,
  answerKey: string | null,
  answer: string,
  work = "",
): Classification {
  if (!answer.trim() && !work.trim()) return tagged("blank", "No answer given.");
  const lines = responseLines(answer, work);
  const shownWork = work.trim().length > 0 || answer.includes("=") || answer.includes(",");
  const simple = simpleLinear(prompt);
  const v = finalValue(answer, lines);
  if (simple) {
    if (!shownWork && v !== null && !close(v, simple.sol)) {
      const named = classifySimple(prompt, simple, v, "");
      if (named.kind !== "unmatched" && named.kind !== "unparsed" && named.kind !== "correct")
        return tagged(
          "final_only",
          `Final answer only (${answer.trim()}). ${named.description} Steps were not shown, so this is not assigned as the cause.`,
        );
      return tagged(
        "final_only",
        `Final answer only (${answer.trim()}). Steps were not shown.`,
      );
    }
    return classifySimple(prompt, simple, v, work || answer);
  }
  const eq = parseEquation(prompt);
  const keyValue = answerKey ? readValue(answerKey) : null;
  const sol = eq?.sol ?? keyValue;
  if (!eq) {
    if (v !== null && keyValue !== null && close(v, keyValue)) return tagged("correct", "");
    const line = sol !== null ? firstIncorrectLine(lines, sol) : null;
    if (line)
      return tagged(
        "unsupported",
        `This form is not fully automatic. The first line that does not check against the answer key is “${line}”.`,
        line,
      );
    return tagged(
      "unsupported",
      "This equation form is not fully automatic. Compare each line with the answer key and edit the draft.",
    );
  }
  if (!shownWork) {
    if (v !== null && close(v, eq.sol)) return tagged("correct", "");
    return tagged(
      "final_only",
      `Final answer only${v !== null ? ` (x = ${fmt(v)})` : ""}. Steps were not shown.`,
    );
  }
  if (v !== null && close(v, eq.sol)) return tagged("correct", "");
  const steps = lines.map(parseStep).filter((s): s is Step => s !== null);
  if (eq.kind === "distributive" && eq.factor !== undefined && eq.innerA !== undefined && eq.innerB !== undefined && eq.rhs !== undefined) {
    const { rhs, innerB } = eq;
    const fullA = eq.factor * eq.innerA;
    const fullB = eq.factor * innerB;
    const partial = steps.find((s) => sameStep(s, fullA, innerB, rhs));
    if (partial)
      return tagged(
        "partial_distribute",
        `Distributed ${fmt(eq.factor)} only to the first term and wrote ${partial.text}. ${fmt(eq.factor)} also multiplies ${fmt(innerB)}, which gives ${fmt(fullA)}x ${fullB >= 0 ? "+" : "−"} ${fmt(Math.abs(fullB))} = ${fmt(rhs)}.`,
        partial.text,
      );
    const flipped = steps.find((s) => sameStep(s, fullA, -fullB, rhs));
    if (flipped)
      return tagged(
        "distribute_sign",
        `The factor ${fmt(eq.factor)} was distributed with the wrong sign in “${flipped.text}”. Distributing gives ${fmt(fullA)}x ${fullB >= 0 ? "+" : "−"} ${fmt(Math.abs(fullB))} = ${fmt(rhs)}.`,
        flipped.text,
      );
    const expanded = steps.find((s) => sameStep(s, fullA, fullB, rhs));
    if (expanded && v !== null && !close(v, eq.sol)) {
      const isolated = steps.find((s) => close(s.b, 0) && close(s.a, fullA) && close(s.c, rhs - fullB));
      if (isolated && !lines.some((l) => /x\s*=/i.test(l) && close(readValue(l) ?? NaN, eq.sol)))
        return tagged(
          "stopped_early",
          `Distribution reached ${fmt(fullA)}x = ${fmt(rhs - fullB)}, then the work stopped before isolating x. Divide both sides by ${fmt(fullA)} to get x = ${fmt(eq.sol)}.`,
          isolated.text,
        );
      return tagged(
        "arithmetic",
        `The first line distributed correctly. A later arithmetic step does not lead to x = ${fmt(eq.sol)}.`,
      );
    }
  }
  if (eq.kind === "both_sides" && v !== null) {
    return tagged(
      "both_sides",
      `Variables appear on both sides. Move the x-terms to one side and the constants to the other, then divide. The solution is x = ${fmt(eq.sol)}. The submitted value was x = ${fmt(v)}.`,
    );
  }
  if (eq.kind === "like_terms" && v !== null) {
    return tagged(
      "like_terms",
      `Like terms need to be combined before isolating x. Combining them gives ${fmt(eq.a)}x = ${fmt(eq.a * eq.sol)}, so x = ${fmt(eq.sol)}. The submitted value was x = ${fmt(v)}.`,
    );
  }
  if (v === null)
    return tagged("unparsed", "The answer could not be read as a value of x.");
  if (eq.fraction && !close(v, eq.sol))
    return tagged(
      "fraction",
      `The fraction in the equation was not undone correctly. The solution is x = ${fmt(eq.sol)}.`,
    );
  const line = firstIncorrectLine(lines, eq.sol);
  if (line)
    return tagged(
      "unmatched",
      `Incorrect. The first line that does not check when x = ${fmt(eq.sol)} is “${line}”.`,
      line,
    );
  if (!close(v, eq.sol))
    return tagged(
      "wrong_inverse",
      `The operations used to isolate x do not undo the equation. The solution is x = ${fmt(eq.sol)}.`,
    );
  return tagged("unmatched", "Incorrect, but the answer does not match a recognised pattern.");
}

export const CONCEPTUAL: ErrorKind[] = [
  "no_divide",
  "multiply",
  "constant_sign",
  "constant_sign_no_divide",
  "partial_distribute",
  "distribute_sign",
  "wrong_inverse",
  "stopped_early",
  "both_sides",
  "like_terms",
  "fraction",
  "sign",
];
export { fmt as formatNumber };
