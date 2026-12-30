import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateAssessments, validateClauses, validateObligationReviews, validateReferences } from "./validate-clauses.mjs";
import { obligationDisposition } from "../app/obligation-disposition.mjs";

const file = new URL("../data/clauses.json", import.meta.url);
const clauses = JSON.parse(readFileSync(file, "utf8"));
const readData = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));

test("the pilot ratings use every material requirement in the defined scope", () => {
  const reviews = readData("obligation-reviews");
  const assessments = readData("clause-assessments");
  const passages = readData("assessment-passages");
  assert.doesNotThrow(() => validateObligationReviews(reviews, assessments, passages));
  const pricing = reviews["australia-eu-12-4"].requirements;
  const climate = reviews["cptpp-20-15:20.15(2)"].requirements;
  const forestry = reviews["meepa-12-9:12.9(2)(c)"].requirements;
  assert.deepEqual(obligationDisposition(pricing), { status: "Amber", decisiveIndex: 0 });
  assert.deepEqual(obligationDisposition(climate), { status: "Green", decisiveIndex: -1 });
  assert.equal(obligationDisposition(forestry).status, "Amber");

  const contextOnly = { ...climate[0], citations: [{ ...climate[0].citations[0], role: "context" }] };
  assert.equal(obligationDisposition([climate[1], contextOnly]).status, "Amber");
  assert.equal(obligationDisposition([]).status, "Amber");
  reviews["cptpp-20-15:20.15(2)"].requirements[0] = contextOnly;
  assert.throws(() => validateObligationReviews(reviews, assessments, passages), /Evidence does not justify Supported/);
});

test("a cited material conflict takes precedence over an open evidence gap", () => {
  // Synthetic conflict used to exercise the Red decision rule.
  const unresolved = { status: "Unverified", citations: [] };
  const conflict = { status: "Contradicted", citations: [{ role: "conflict" }] };
  assert.deepEqual(obligationDisposition([unresolved, conflict]), { status: "Red", decisiveIndex: 1 });
  assert.equal(obligationDisposition([{ ...conflict, citations: [] }]).status, "Amber");
});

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
    assert.match(source.pathname, new RegExp(`/(?:a-eu-fta|australia-eu-fta-text)-chapter-${clause.article.split(".")[0]}-.*\\.pdf$`));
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

test("consultation guidance covers all indexed articles and excerpts in the four review chapters", () => {
  const { offices, sources, routes } = readData("consultation-routes");
  const clauses = readData("clauses");
  const prefixes = ["australia-eu-12-", "australia-eu-18-", "meepa-12-", "cptpp-20-"];
  const covered = clauses.filter(({ id }) => prefixes.some((prefix) => id.startsWith(prefix)));
  const knownIds = new Set(covered.flatMap(({ id, provisions = [] }) => [
    id, ...provisions.map(({ article }) => `${id}:${article}`),
  ]));
  assert.equal(covered.length, 72);
  const chapter18 = covered.filter(({ id }) => id.startsWith("australia-eu-18-"));
  assert.equal(chapter18.length, 15);
  assert.ok(routes["australia-eu-18-9:18.9(3)(a)"]?.length);
  for (const { id, provisions = [] } of covered) {
    assert.ok(routes[id]?.length, `Missing consultation routes for ${id}`);
    for (const { article } of provisions) {
      const excerpt = routes[`${id}:${article}`] ?? [];
      const keys = [...routes[id], ...excerpt].map((route) => route.id);
      assert.equal(new Set(keys).size, keys.length, `Duplicate excerpt consultation key for ${id}:${article}`);
    }
    if (id.startsWith("australia-eu-")) {
      assert.ok(routes[id].every((route) => route.sources.length > 0), `Missing Australia–EU consultation references for ${id}`);
    }
  }
  for (const [id, items] of Object.entries(routes)) {
    assert.ok(knownIds.has(id), `Unrecognised consultation article ${id}`);
    const keys = items.map((item) => item.id);
    assert.equal(new Set(keys).size, keys.length, `Duplicate consultation key for ${id}`);
    for (const item of items) {
      assert.ok(item.finding?.trim() && item.question?.trim(), `Incomplete consultation route for ${id}`);
      const office = offices[item.office];
      assert.ok(office?.role && office?.contactLabel, `Missing office for ${id}`);
      assert.equal(new URL(office.contactUrl).protocol, "https:");
      for (const sourceId of item.sources) {
        assert.ok(sources[sourceId]?.label, `Unknown source ${sourceId} for ${id}`);
        assert.equal(new URL(sources[sourceId].url).protocol, "https:");
      }
    }
  }
  assert.equal(new URL(offices.agc.contactUrl).protocol, "https:");
  assert.ok(sources.legal.label.includes("145(2)"));
});
