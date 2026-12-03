import { it, expect } from "vitest";
import { parseCsv } from "./csv";
it("preserves quoted commas and shown work on CSV import", () => {
  const r = parseCsv(
    'student_id,answer,work\n00000000-0000-4000-8000-000000000001,"x = 7","2x = 14, then divide"',
  );
  expect(r[0]?.work[0]).toBe("2x = 14, then divide");
});
it("rejects duplicate student rows", () => {
  const row = "00000000-0000-4000-8000-000000000001,x = 7,2x = 14";
  expect(() => parseCsv(`student_id,answer,work\n${row}\n${row}`)).toThrow("Duplicate");
});
