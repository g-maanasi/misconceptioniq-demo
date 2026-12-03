// Deterministic verification for one-variable linear equations of the form ax ± b = c.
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
  | "unsupported";
export type Classification = { kind: ErrorKind; description: string };

const round = (n: number) => Math.round(n * 1000) / 1000;
const fmt = (n: number) => String(round(n));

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

export function readValue(answer: string): number | null {
  const s = answer.replace(/−/g, "-").replace(/\s+/g, "");
  const m = /^x=(-?\d+(?:\.\d+)?)$/i.exec(s) ?? /^(-?\d+(?:\.\d+)?)$/.exec(s);
  return m ? Number(m[1]) : null;
}

const close = (x: number, y: number) => Math.abs(x - y) < 1e-9;

export function solutionSteps(prompt: string): string[] | null {
  const e = parseLinear(prompt);
  if (!e) return null;
  const op = e.b >= 0 ? `subtract ${e.b}` : `add ${-e.b}`;
  return [
    prompt.replace(/^Solve\s*/i, "").replace(/\.$/, ""),
    `${e.a}x = ${fmt(e.rhs)}  (${op} on both sides)`,
    `x = ${fmt(e.sol)}  (divide both sides by ${e.a})`,
  ];
}

/** Classify a student's answer. Descriptions describe the work, never the student's thinking. */
export function classify(
  prompt: string,
  answerKey: string | null,
  answer: string,
  work = "",
): Classification {
  if (!answer.trim()) return { kind: "blank", description: "No answer given." };
  const e = parseLinear(prompt);
  const v = readValue(answer);
  if (!e) {
    const key = answerKey ? readValue(answerKey) : null;
    if (v !== null && key !== null && close(v, key)) return { kind: "correct", description: "" };
    return {
      kind: "unsupported",
      description: "Question format is not supported by the deterministic checker.",
    };
  }
  if (v === null)
    return { kind: "unparsed", description: "The answer could not be read as a value of x." };
  const { a, b, c, rhs } = e;
  const bAbs = Math.abs(b);
  const wrongOp =
    b > 0 ? `Added ${bAbs} instead of subtracting it` : `Subtracted ${bAbs} instead of adding it`;
  if (close(v, e.sol)) return { kind: "correct", description: "" };
  if (a !== 1 && close(v, rhs))
    return {
      kind: "no_divide",
      description: `Removed the constant correctly (${a}x = ${fmt(rhs)}) but did not divide by the coefficient ${a}.`,
    };
  if (a !== 1 && close(v, rhs * a))
    return {
      kind: "multiply",
      description: `Removed the constant correctly (${a}x = ${fmt(rhs)}), then multiplied by ${a} instead of dividing.`,
    };
  if (close(v, (c + b) / a))
    return {
      kind: "constant_sign",
      description: `${wrongOp} (${a}x = ${fmt(c + b)}), then divided by ${a}.`,
    };
  if (a !== 1 && close(v, c + b))
    return {
      kind: "constant_sign_no_divide",
      description: `${wrongOp} (${a}x = ${fmt(c + b)}) and did not divide by ${a}.`,
    };
  const w = work.replace(/−/g, "-").replace(/\s+/g, "").toLowerCase();
  if (w && w.includes(`${a}x=${fmt(rhs)}`))
    return {
      kind: "slip",
      description: `Shown work reaches ${a}x = ${fmt(rhs)} correctly; the final value looks like a one-off arithmetic slip.`,
    };
  return {
    kind: "unmatched",
    description: "Incorrect, but the answer does not match a recognised pattern.",
  };
}

export const CONCEPTUAL: ErrorKind[] = [
  "no_divide",
  "multiply",
  "constant_sign",
  "constant_sign_no_divide",
];
export { fmt as formatNumber };
