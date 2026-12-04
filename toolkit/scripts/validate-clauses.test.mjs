import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateAssessments, validateClauses, validateReferences } from "./validate-clauses.mjs";

const file = new URL("../data/clauses.json", import.meta.url);
const clauses = JSON.parse(readFileSync(file, "utf8"));
const readData = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));

test("each published article and excerpt has an assessment with resolvable evidence references", () => {
  const assessments = readData("clause-assessments");
  const passages = readData("assessment-passages");
  const documents = readData("references");
  assert.doesNotThrow(() => validateAssessments(assessments, passages, documents, clauses));
  const { "cptpp-20-15:20.15(2)": energy, ...missingExcerpt } = assessments;
  assert.throws(() => validateAssessments(missingExcerpt, passages, documents, clauses),
    /Missing assessment for cptpp-20-15:20\.15\(2\)/);
  assert.throws(() => validateAssessments({
    ...assessments, "cptpp-20-15:20.15(2)": { ...energy, evidence: [] },
  }, passages, documents, clauses), /Acceptable requires cited direct support/);
  assert.throws(() => validateAssessments({
    ...assessments, "cptpp-20-15:20.15(2)": {
      ...energy, evidence: energy.evidence.map((item) => ({ ...item, level: "context" })),
    },
  }, passages, documents, clauses), /Acceptable requires cited direct support/);
  assert.throws(() => validateAssessments({
    ...assessments, "cptpp-20-15:20.15(2)": {
      ...energy, evidence: [{ ...energy.evidence[0], relevance: "" }],
    },
  }, passages, documents, clauses), /invalid evidence passages/);
  assert.throws(() => validateAssessments({
    ...assessments, "cptpp-20-15:20.15(2)": {
      ...energy, review: { ...energy.review, checks: {
        policy: { rating: "Red", reason: "Unsupported conflict", passages: [] },
      } },
    },
  }, passages, documents, clauses), /invalid policy check or cited evidence/);
});

test("the published clauses pass validation", () => {
  assert.doesNotThrow(() => validateClauses(clauses));
});

test("a missing source URL reports the clause and field", () => {
  const { sourceUrl, ...incomplete } = clauses[0];
  assert.throws(
    () => validateClauses([incomplete]),
    /Clause cptpp-20-1: missing or empty sourceUrl/,
  );
});

test("all four complete chapters are indexed in treaty order", () => {
  for (const [agreement, chapter, count] of [
    ["CPTPP", 20, 23],
    ["MEEPA", 12, 18],
    ["Australia–EU FTA", 12, 16],
    ["Australia–EU FTA", 18, 15],
  ]) {
    const articles = clauses.filter((clause) =>
      clause.agreement === agreement && clause.article.startsWith(`${chapter}.`),
    );
    assert.deepEqual(
      articles.map((clause) => clause.article),
      Array.from({ length: count }, (_, index) => `${chapter}.${index + 1}`),
    );
  }
});

test("Australia–EU articles link to the official provisional text and carry its status", () => {
  const articles = clauses.filter((clause) => clause.agreement === "Australia–EU FTA");
  assert.equal(articles.length, 31);
  for (const clause of articles) {
    const source = new URL(clause.sourceUrl);
    assert.equal(source.hostname, "www.dfat.gov.au");
    assert.match(source.pathname, new RegExp(`/a-eu-fta-chapter-${clause.article.split(".")[0]}-.*\\.pdf$`));
    assert.match(source.hash, /^#page=[1-9]\d*$/);
    assert.match(clause.sourceStatus, /Provisional text.*not yet in force/);
  }
});

test("the four original paragraph excerpts remain under their parent articles", () => {
  const ids = new Set(clauses.flatMap((clause) => (clause.provisions ?? []).map((provision) => provision.article)));
  for (const article of ["20.15(2)", "20.17(3)(a)", "12.7(1)", "12.9(2)(c)"]) {
    assert.ok(ids.has(article), `Missing original excerpt for Article ${article}`);
  }
});

test("the ministry catalogue and article references agree", () => {
  const data = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
  const documents = data("references.json");
  const links = data("article-references.json");
  assert.equal(documents.filter((document) => document.publisher === "PETRA").length, 14);
  assert.ok(documents.some((document) => document.publisher === "NRES"));
  assert.doesNotThrow(() => validateReferences(documents, links, clauses));
  assert.throws(() => validateReferences(documents, {
    "cptpp-20-15": [{ referenceId: "missing", locator: "Section 3" }],
  }, clauses), /unknown reference ID missing/);
});


test("the clause bank has at least one treaty excerpt for each proposal topic", () => {
  const topics = JSON.parse(readFileSync(new URL("../data/proposal-topics.json", import.meta.url), "utf8"));
  for (const topic of topics) {
    assert.ok(clauses.some((clause) => clause.topics.includes(topic) && clause.provisions?.length),
      `Missing treaty excerpt for ${topic}`);
  }
});
