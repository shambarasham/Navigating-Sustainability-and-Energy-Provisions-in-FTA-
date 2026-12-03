import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateClauses } from "./validate-clauses.mjs";

const file = new URL("../data/clauses.json", import.meta.url);
const clauses = JSON.parse(readFileSync(file, "utf8"));

test("the published CPTPP and MEEPA clauses pass validation", () => {
  assert.doesNotThrow(() => validateClauses(clauses));
});

test("a missing source URL reports the clause and field", () => {
  const { sourceUrl, ...incomplete } = clauses[0];
  assert.throws(
    () => validateClauses([incomplete]),
    /Clause cptpp-20-15-2: missing or empty sourceUrl/,
  );
});
