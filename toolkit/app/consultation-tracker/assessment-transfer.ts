import type { AssessmentTransfer } from "./model";

const transferPrefix = "fta-toolkit-assessment-transfer:";
const transferLifetime = 30 * 60 * 1000;

export function prepareAssessmentTransfer(transfer: AssessmentTransfer) {
  const token = crypto.randomUUID();
  const now = Date.now();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(transferPrefix) && !readAssessmentTransfer(key.slice(transferPrefix.length), now)) {
      localStorage.removeItem(key);
    }
  }
  localStorage.setItem(transferPrefix + token, JSON.stringify({
    assessment: transfer,
    expiresAt: now + transferLifetime,
  }));
  return `/consultation-tracker/?assessment=${token}#tracker-editor`;
}

export function readAssessmentTransfer(token: string, now = Date.now()): AssessmentTransfer | undefined {
  if (!/^[\da-f-]{36}$/i.test(token)) return;
  const raw = localStorage.getItem(transferPrefix + token);
  if (!raw) return;
  try {
    const { assessment, expiresAt } = JSON.parse(raw) as { assessment: AssessmentTransfer; expiresAt: number };
    if (expiresAt > now && typeof assessment.clauseId === "string" &&
      typeof assessment.version === "string" && assessment.version.trim() &&
      (assessment.rating === "Amber" || assessment.rating === "Red") &&
      Array.isArray(assessment.suggestions) && assessment.suggestions.every(({ id, office, question }) =>
        typeof id === "string" && typeof office === "string" && typeof question === "string",
      )) return assessment;
  } catch {
    return undefined;
  }
}

export function discardAssessmentTransfer(token: string) {
  localStorage.removeItem(transferPrefix + token);
  const current = new URL(window.location.href);
  if (current.searchParams.get("assessment") !== token) return;
  current.searchParams.delete("assessment");
  history.replaceState(history.state, "", current);
}
