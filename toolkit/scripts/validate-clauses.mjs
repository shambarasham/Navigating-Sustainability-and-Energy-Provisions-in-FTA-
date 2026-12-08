import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const requiredText = ["id", "agreement", "chapter", "article", "title", "wording", "sourceUrl"];
const topics = new Set([
  ...readData("proposal-topics.json"),
  "Circular economy",
  "Cooperation",
  "Environmental governance",
  "Implementation and disputes",
  "Labour and inclusion",
  "Marine environment and fisheries",
  "Ozone protection",
  "Public participation",
  "Responsible business conduct",
  "Sustainable trade",
]);

function validateSource(value, label) {
  const source = typeof value === "string" ? URL.parse(value) : null;
  if (!source || source.protocol !== "https:" || source.username || source.password) {
    throw new Error(`${label}: sourceUrl must be a public HTTPS URL`);
  }
}

export function validateClauses(clauses) {
  if (!Array.isArray(clauses) || clauses.length === 0) {
    throw new Error("Clause bank: expected at least one published clause");
  }

  const ids = new Set();
  for (const [index, clause] of clauses.entries()) {
    if (!clause || typeof clause !== "object" || Array.isArray(clause)) {
      throw new Error(`Clause record ${index + 1}: expected an object`);
    }

    const label = clause.id ? `Clause ${clause.id}` : `Clause record ${index + 1}`;
    for (const field of requiredText) {
      if (typeof clause[field] !== "string" || !clause[field].trim()) {
        throw new Error(`${label}: missing or empty ${field}`);
      }
    }
    if (ids.has(clause.id)) {
      throw new Error(`${label}: duplicate id`);
    }
    ids.add(clause.id);

    if (!["full", "excerpt", "summary"].includes(clause.wordingKind)) {
      throw new Error(`${label}: wordingKind must be full, excerpt, or summary`);
    }
    if (!Array.isArray(clause.topics) || clause.topics.length === 0 ||
        !clause.topics.every((topic) => topics.has(topic))) {
      throw new Error(`${label}: topics must contain recognised topic tags`);
    }

    validateSource(clause.sourceUrl, label);
    if (clause.sourceStatus !== undefined &&
        (typeof clause.sourceStatus !== "string" || !clause.sourceStatus.trim())) {
      throw new Error(`${label}: sourceStatus must be non-empty text when supplied`);
    }
    if (clause.provisions === undefined) continue;
    if (!Array.isArray(clause.provisions)) {
      throw new Error(`${label}: provisions must be an array`);
    }
    for (const provision of clause.provisions) {
      if (typeof provision?.article !== "string" ||
          !provision.article.startsWith(clause.article + "(") ||
          typeof provision.wording !== "string" || !provision.wording.trim()) {
        throw new Error(`${label}: provision must include a child article number and excerpt`);
      }
      validateSource(provision.sourceUrl, `${label} / Article ${provision.article}`);
    }
  }
}

export function validateReferences(documents, articleReferences, clauses) {
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new Error("Reference catalogue: expected at least one document");
  }
  const documentIds = new Set();
  for (const document of documents) {
    const label = `Reference ${document?.id ?? "(missing ID)"}`;
    for (const field of ["id", "title", "publisher", "kind", "officialUrl"]) {
      if (typeof document?.[field] !== "string" || !document[field].trim()) {
        throw new Error(`${label}: missing or empty ${field}`);
      }
    }
    if (documentIds.has(document.id)) throw new Error(`${label}: duplicate ID`);
    documentIds.add(document.id);
    validateSource(document.officialUrl, label);
    if (document.blobUrl !== undefined) validateSource(document.blobUrl, label);
  }

  if (!articleReferences || typeof articleReferences !== "object" || Array.isArray(articleReferences)) {
    throw new Error("Article references: expected an object keyed by clause ID");
  }
  const clauseIds = new Set(clauses.map((clause) => clause.id));
  for (const [clauseId, links] of Object.entries(articleReferences)) {
    if (!clauseIds.has(clauseId)) throw new Error(`Unknown clause ID: ${clauseId}`);
    if (!Array.isArray(links) || !links.length) throw new Error(`${clauseId}: expected reference links`);
    for (const link of links) {
      if (!documentIds.has(link?.referenceId)) {
        throw new Error(`${clauseId}: unknown reference ID ${link?.referenceId}`);
      }
      if (typeof link.locator !== "string" || !link.locator.trim()) {
        throw new Error(`${clauseId} / ${link.referenceId}: missing locator`);
      }
      if (link.pdfPage !== undefined && (!Number.isSafeInteger(link.pdfPage) || link.pdfPage < 1)) {
        throw new Error(`${clauseId} / ${link.referenceId}: invalid PDF page`);
      }
    }
  }
}

export function validateAssessments(assessments, passages, documents, clauses) {
  const documentIds = new Set(documents.map(({ id }) => id));
  for (const [id, passage] of Object.entries(passages)) {
    if (!documentIds.has(passage.referenceId) || !passage.locator?.trim() || !passage.summary?.trim()) {
      throw new Error(`Assessment passage ${id}: expected a catalogue document, locator and summary`);
    }
    if (passage.pdfPage !== undefined && (!Number.isSafeInteger(passage.pdfPage) || passage.pdfPage < 1)) {
      throw new Error(`Assessment passage ${id}: invalid PDF page`);
    }
  }

  const clauseIds = new Set(clauses.flatMap(({ id, provisions = [] }) =>
    [id, ...provisions.map(({ article }) => `${id}:${article}`)],
  ));
  for (const id of clauseIds) {
    if (!Object.hasOwn(assessments, id)) throw new Error(`Missing assessment for ${id}`);
  }
  for (const [id, assessment] of Object.entries(assessments)) {
    if (!clauseIds.has(id)) throw new Error(`Unknown assessment source ${id}`);
    if (!assessment.finding?.trim() || !assessment.gap?.trim()) {
      throw new Error(`Assessment ${id}: expected a finding and a follow-up`);
    }
    if (!Array.isArray(assessment.evidence) ||
        assessment.evidence.some((item) => !item || !Object.hasOwn(passages, item.passageId) ||
          !["direct", "partial", "context"].includes(item.level) ||
          typeof item.relevance !== "string" || !item.relevance.trim()) ||
        new Set(assessment.evidence.map(({ passageId }) => passageId)).size !== assessment.evidence.length) {
      throw new Error(`Assessment ${id}: invalid evidence passages`);
    }
    if (assessment.acceptable !== undefined && typeof assessment.acceptable !== "boolean") {
      throw new Error(`Assessment ${id}: invalid acceptable flag`);
    }
    if (assessment.acceptable && !assessment.evidence.some(({ level }) => level === "direct")) {
      throw new Error(`Assessment ${id}: Acceptable requires cited direct support`);
    }
    const review = assessment.review;
    if (!review?.requirement?.trim() || !review.action?.trim() ||
        (assessment.acceptable && !review.decisionReason?.trim())) {
      throw new Error(`Assessment ${id}: missing review scope, next step or rationale for Acceptable`);
    }
    const linkedPassages = new Set(assessment.evidence.map(({ passageId }) => passageId));
    for (const [dimension, check] of Object.entries(review.checks ?? {})) {
      if (!["commitments", "policy", "implementation", "energy", "economics"].includes(dimension) ||
          !["Green", "Amber", "Red", "Evidence needed", "Not applicable"].includes(check?.rating) ||
          !check.reason?.trim() || !Array.isArray(check.passages) ||
          check.passages.some((passage) => !linkedPassages.has(passage)) ||
          (["Green", "Amber", "Red"].includes(check.rating) && !check.passages.length) ||
          (check.rating === "Red" && assessment.acceptable)) {
        throw new Error(`Assessment ${id}: invalid ${dimension} check or cited evidence`);
      }
    }
  }
}

export function validateObligationReviews(reviews, assessments, passages) {
  const pilotIds = ["australia-eu-12-4", "cptpp-20-15:20.15(2)", "meepa-12-9:12.9(2)(c)"];
  const hasText = (value) => typeof value === "string" && value.trim().length > 0;
  for (const id of pilotIds) {
    if (!Object.hasOwn(reviews, id)) throw new Error(`Missing obligation review for ${id}`);
  }
  for (const [id, review] of Object.entries(reviews)) {
    if (!Object.hasOwn(assessments, id) || !hasText(review?.scope) ||
        !Array.isArray(review.requirements) || review.requirements.length === 0) {
      throw new Error(`Invalid obligation review for ${id}`);
    }
    const titles = new Set();
    for (const requirement of review.requirements) {
      if (["title", "locator", "finding", "reviewer", "toResolve"].some((field) => !hasText(requirement?.[field])) ||
          !["Supported", "Partial", "Unverified", "Contradicted"].includes(requirement.status) ||
          !Array.isArray(requirement.citations) || titles.has(requirement.title)) {
        throw new Error(`Invalid treaty requirement in ${id}`);
      }
      titles.add(requirement.title);
      if (requirement.citations.some((citation) =>
        !citation || !Object.hasOwn(passages, citation.passageId) ||
        !["support", "context", "conflict"].includes(citation.role) ||
        !hasText(citation.version) || !hasText(citation.coverage)) ||
        new Set(requirement.citations.map(({ passageId }) => passageId)).size !== requirement.citations.length) {
        throw new Error(`Invalid obligation citation for ${id} / ${requirement.title}`);
      }
      const supports = requirement.citations.some(({ role }) => role === "support");
      const conflicts = requirement.citations.some(({ role }) => role === "conflict");
      if ((["Supported", "Partial"].includes(requirement.status) && !supports) ||
          (requirement.status === "Contradicted") !== conflicts) {
        throw new Error(`Evidence does not justify ${requirement.status} for ${id} / ${requirement.title}`);
      }
    }
  }
}

function readData(filename) {
  return JSON.parse(readFileSync(new URL(`../data/${filename}`, import.meta.url), "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const clauses = readData("clauses.json");
    const documents = readData("references.json");
    const assessments = readData("clause-assessments.json");
    const passages = readData("assessment-passages.json");
    validateClauses(clauses);
    validateReferences(documents, readData("article-references.json"), clauses);
    validateAssessments(assessments, passages, documents, clauses);
    validateObligationReviews(readData("obligation-reviews.json"), assessments, passages);
  } catch (error) {
    console.error(`Toolkit data validation failed: ${error.message}`);
    process.exitCode = 1;
  }
}
