export const followUpStatuses = ["Awaiting reply", "Reply received", "Closed"] as const;
export const legalStatuses = ["Not sent to AGC", "AGC review pending", "Changes requested", "Verified by AGC"] as const;

export type FollowUp = {
  id: string;
  office: string;
  question: string;
  dueDate: string;
  reply: string;
  source: string;
  status: typeof followUpStatuses[number];
};

export type AssessmentRating = "Amber" | "Red";

export type AssessmentTransfer = {
  clauseId: string;
  version: string;
  rating: AssessmentRating;
  suggestions: { id: string; office: string; question: string }[];
};

export type HistoryChange = {
  subject: string;
  field: string;
  before: string;
  after: string;
};

export type ReviewHistoryEntry = {
  id: string;
  savedAt: string;
  actor: string;
  role: DemoRole;
  changes: HistoryChange[];
};

export type ClauseReview = {
  clauseId: string;
  version: string;
  assessmentRating?: AssessmentRating;
  assignedToInvitedOfficer: boolean;
  history?: ReviewHistoryEntry[];
  followUps: FollowUp[];
  legal: {
    status: typeof legalStatuses[number];
    verifiedBy: string;
    reference: string;
    verifiedOn: string;
  };
};

export function emptyReview(clauseId: string, version: string): ClauseReview {
  return {
    clauseId,
    version,
    assignedToInvitedOfficer: false,
    followUps: [],
    legal: { status: "Not sent to AGC", verifiedBy: "", reference: "", verifiedOn: "" },
  };
}

export function emptyFollowUp(id: string): FollowUp {
  return { id, office: "", question: "", dueDate: "", reply: "", source: "", status: "Awaiting reply" };
}

export function reviewKey({ clauseId, version }: Pick<ClauseReview, "clauseId" | "version">) {
  return JSON.stringify([clauseId, version.trim()]);
}

export function findReviewForVersion(reviews: ClauseReview[], clauseId: string, version: string) {
  if (!clauseId || !version.trim()) return;
  const key = reviewKey({ clauseId, version });
  return reviews.find((review) => reviewKey(review) === key);
}

const malaysiaDateTime = new Intl.DateTimeFormat("en-MY", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric",
  minute: "2-digit", second: "2-digit", timeZone: "Asia/Kuala_Lumpur",
});

export function formatHistoryTime(savedAt: string) {
  return malaysiaDateTime.format(new Date(savedAt));
}

export function consultationRecordText(review: ClauseReview) {
  const history = review.history ?? [];
  return [
    "", "Saved sample consultation",
    `Clause version: ${review.version}`,
    ...(review.assessmentRating ? [`Saved follow-up rating: ${review.assessmentRating}`] : []),
    `AGC review status: ${review.legal.status}`,
    ...(review.legal.status === "Verified by AGC" ? [
      `AGC written reference: ${review.legal.reference}`,
      `Issued by: ${review.legal.verifiedBy}`,
      `Verification date: ${review.legal.verifiedOn}`,
    ] : []),
    `Open follow-ups: ${pendingCount(review)}`,
    ...review.followUps.flatMap(({ office, question, status, dueDate, reply, source }) => [
      "", office, `Question: ${question}`,
      `Follow-up status: ${status}`,
      ...(dueDate ? [`Due date: ${dueDate}`] : []),
      `Saved reply: ${reply.trim() || "Awaiting reply"}`,
      ...(source.trim() ? [`Supporting source: ${source}`] : []),
    ]),
    "", "Sample tracker change history",
    `Clause version: ${review.version}`,
    ...(history.length ? [
      "Officer names and roles are simulated. Times are shown in Malaysia time.",
      ...history.slice().reverse().flatMap(({ actor, role, savedAt, changes }) => [
        "", `${actor} · ${role} · ${formatHistoryTime(savedAt)}`,
        ...changes.flatMap(({ field, subject, before, after }) => [
          "", `${field} (${subject})`,
          `Previous value: ${before || "—"}`,
          `New value: ${after || "—"}`,
        ]),
      ]),
    ] : ["No changes have been logged for this version."]),
  ];
}

export function pendingCount(review: ClauseReview) {
  return review.followUps.filter(({ status }) => status !== "Closed").length;
}

function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function overdueCount(review: ClauseReview, today: string) {
  return review.followUps.filter(({ status, dueDate }) =>
    status !== "Closed" && isDate(dueDate) && dueDate < today,
  ).length;
}

export function reviewProblem(review: ClauseReview, today: string): string | undefined {
  if (!review.clauseId || !review.version.trim()) return "Select a clause and enter its version.";
  if (!legalStatuses.includes(review.legal.status)) return "Select a valid AGC review status.";
  if (review.legal.status === "Verified by AGC") {
    if (!review.legal.verifiedBy.trim() || !review.legal.reference.trim()) {
      return "Enter the official AGC reference and who issued the verification.";
    }
    if (!isDate(review.legal.verifiedOn) || review.legal.verifiedOn > today) {
      return "Enter an AGC verification date that is today or earlier.";
    }
  }
  for (const followUp of review.followUps) {
    if (!followUp.office.trim() || !followUp.question.trim()) return "Give each follow-up an office and a question.";
    if (!followUpStatuses.includes(followUp.status)) return "Select a valid follow-up status.";
    if (followUp.dueDate && !isDate(followUp.dueDate)) return "Enter a valid follow-up due date.";
    if (followUp.status !== "Awaiting reply" && !followUp.reply.trim()) {
      return "Record the reply or resolution before marking a follow-up received or closed.";
    }
  }
}

export function upsertReview(reviews: ClauseReview[], next: ClauseReview) {
  const key = reviewKey(next);
  return [...reviews.filter((review) => reviewKey(review) !== key), next];
}

export const demoRoles = ["PETRA officer", "Invited ministry officer", "PETRA legal liaison"] as const;
export type DemoRole = typeof demoRoles[number];

export const demoActors: Record<DemoRole, readonly string[]> = {
  "PETRA officer": ["PETRA officer A", "PETRA officer B"],
  "Invited ministry officer": ["Invited ministry officer A"],
  "PETRA legal liaison": ["PETRA legal liaison A"],
};

const followedFields = [
  ["reply", "Reply"],
  ["source", "Supporting source"],
  ["status", "Follow-up status"],
  ["dueDate", "Follow-up due date"],
] as const;

const legalHistoryFields = [
  ["status", "AGC review status"],
  ["reference", "AGC written reference"],
  ["verifiedBy", "AGC verification issuer"],
  ["verifiedOn", "AGC verification date"],
] as const;

export function recordReviewHistory(
  stored: ClauseReview | undefined,
  saved: ClauseReview,
  entry: Omit<ReviewHistoryEntry, "changes">,
): ClauseReview {
  const previous = stored && reviewKey(stored) === reviewKey(saved) ? stored : undefined;
  const changes: HistoryChange[] = [];
  function compare(subject: string, field: string, before: string, after: string) {
    if (before !== after) changes.push({ subject, field, before, after });
  }

  const beforeById = new Map(previous?.followUps.map((item) => [item.id, item]));
  const afterById = new Map(saved.followUps.map((item) => [item.id, item]));
  for (const id of new Set([...beforeById.keys(), ...afterById.keys()])) {
    const before = beforeById.get(id);
    const after = afterById.get(id);
    const subject = `${after?.office ?? before?.office} · ${after?.question ?? before?.question}`;
    if (!before || !after) {
      compare(subject, "Follow-up", before ? "Present" : "", after ? "Added" : "");
    }
    for (const [field, label] of followedFields) {
      compare(subject, label, before?.[field] ?? "", after?.[field] ?? "");
    }
  }

  const beforeLegal = previous?.legal ?? emptyReview(saved.clauseId, saved.version).legal;
  for (const [field, label] of legalHistoryFields) {
    compare("AGC review", label, beforeLegal[field], saved.legal[field]);
  }

  const history = previous?.history ?? [];
  return { ...saved, history: changes.length ? [...history, { ...entry, changes }] : history };
}

export function canViewReview(review: ClauseReview, role: DemoRole) {
  return role !== "Invited ministry officer" || review.assignedToInvitedOfficer;
}

export function reviewForRole(next: ClauseReview, stored: ClauseReview | undefined, role: DemoRole): ClauseReview | undefined {
  if (role === "Invited ministry officer") {
    if (!stored || !canViewReview(stored, role)) return undefined;
    return {
      ...stored,
      followUps: stored.followUps.map((previous) => {
        const reply = next.followUps.find(({ id }) => id === previous.id);
        if (!reply || previous.status === "Closed") return previous;
        const { reply: text, source } = reply;
        return { ...previous, reply: text, source, status: text.trim() ? "Reply received" : "Awaiting reply" };
      }),
    };
  }
  if (role === "PETRA legal liaison") return next;

  if (next.legal.status === "Verified by AGC" || stored?.legal.status === "Verified by AGC") {
    return { ...next, legal: stored?.legal ?? emptyReview(next.clauseId, next.version).legal };
  }
  return next;
}

export function draftFromAssessment(assessment: AssessmentTransfer, existing?: ClauseReview): ClauseReview {
  const review = existing?.clauseId === assessment.clauseId && existing.version.trim() === assessment.version.trim()
    ? existing : emptyReview(assessment.clauseId, assessment.version.trim());
  const followUps = [...review.followUps];
  const ids = new Set(followUps.map(({ id }) => id));

  for (const { id, office, question } of assessment.suggestions) {
    const followUpId = `assessment-${encodeURIComponent(id)}`;
    if (ids.has(followUpId)) continue;
    if (followUps.some((item) => item.office.trim() === office.trim() && item.question.trim() === question.trim())) continue;
    ids.add(followUpId);
    followUps.push({ ...emptyFollowUp(followUpId), office, question });
  }

  return { ...review, assessmentRating: assessment.rating, followUps };
}
