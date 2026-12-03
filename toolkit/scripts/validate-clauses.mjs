import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const requiredText = ["id", "agreement", "chapter", "article", "title", "wording", "sourceUrl"];
const topics = new Set([
  "Energy and electricity",
  "Climate change",
  "Biodiversity",
  "Forestry",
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const file = new URL("../data/clauses.json", import.meta.url);
    validateClauses(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    console.error(`Clause data validation failed: ${error.message}`);
    process.exitCode = 1;
  }
}
