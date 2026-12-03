import { z } from "zod";
export function parseCsv(text: string) {
  const all: string[][] = [];
  let row: string[] = [],
    cell = "",
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quote && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quote = !quote;
    } else if (c === "," && !quote) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" && !quote) {
      row.push(cell.replace(/\r$/, ""));
      all.push(row);
      row = [];
      cell = "";
    } else cell += c ?? "";
  }
  if (quote) throw new Error("Unclosed CSV quotation");
  if (cell || row.length) {
    row.push(cell);
    all.push(row);
  }
  const header = all.shift()?.map((x) => x.trim());
  if (!header || header[0] !== "student_id" || header[1] !== "answer" || header[2] !== "work")
    throw new Error("Expected columns student_id, answer, work");
  const rows = all
    .filter((r) => r.some(Boolean))
    .map((r) => ({
      studentId: z.string().uuid().parse(r[0]),
      answers: [r[1] ?? ""],
      work: [r[2] ?? ""],
    }));
  if (rows.length > 500) throw new Error("At most 500 responses per import");
  if (new Set(rows.map((r) => r.studentId)).size !== rows.length)
    throw new Error("Duplicate student IDs in CSV");
  return rows;
}
