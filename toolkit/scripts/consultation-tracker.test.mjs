import assert from "node:assert/strict";
import test from "node:test";
import {
  canViewReview, consultationRecordText, draftFromAssessment, emptyFollowUp, emptyReview, findReviewForVersion, overdueCount, pendingCount, recordReviewHistory, reviewForRole, reviewProblem, upsertReview,
} from "../app/consultation-tracker/model.ts";

test("AGC verification requires a separate official reference, issuer and valid past or present date", () => {
  const review = emptyReview("australia-eu-18-3", "draft v1");
  review.legal.status = "Verified by AGC";
  assert.match(reviewProblem(review, "2026-12-30"), /official AGC reference/);
  Object.assign(review.legal, { verifiedBy: "Sample legal office", reference: "Sample reference", verifiedOn: "2026-02-30" });
  assert.match(reviewProblem(review, "2026-12-30"), /verification date/);
  review.legal.verifiedOn = "2027-01-01";
  assert.match(reviewProblem(review, "2026-12-30"), /verification date/);
  review.legal.verifiedOn = "2026-12-30";
  assert.equal(reviewProblem(review, "2026-12-30"), undefined);
});

test("version changes leave signed-off versions intact, with the new version awaiting its own review", () => {
  const v1 = emptyReview("meepa-12-9", "draft v1");
  v1.legal.status = "Verified by AGC";
  const v2 = emptyReview("meepa-12-9", "draft v2");
  const rows = upsertReview(upsertReview([], v1), v2);
  assert.deepEqual(rows.map(({ version, legal }) => [version, legal.status]), [
    ["draft v1", "Verified by AGC"],
    ["draft v2", "Not sent to AGC"],
  ]);
  assert.equal(upsertReview(rows, { ...v2, version: " draft v2 " }).length, 2);
});

test("due follow-ups and outstanding replies can be distinguished from closed items", () => {
  const review = emptyReview("cptpp-20-3", "draft v1");
  const entry = { ...emptyFollowUp("test"), office: "Sample office", question: "Sample question", dueDate: "2026-12-29" };
  review.followUps.push(entry);
  assert.equal(pendingCount(review), 1);
  assert.equal(overdueCount(review, "2026-12-30"), 1);
  entry.status = "Reply received";
  assert.match(reviewProblem(review, "2026-12-30"), /Record the reply/);
  entry.reply = "Sample reply";
  entry.source = "Sample source";
  assert.equal(reviewProblem(review, "2026-12-30"), undefined);
  entry.status = "Closed";
  assert.equal(pendingCount(review), 0);
  assert.equal(overdueCount(review, "2026-12-30"), 0);
});

test("the simulated invited officer can submit only replies and sources for an assigned record", () => {
  const previous = emptyReview("meepa-12-9", "draft v1");
  previous.followUps.push({ ...emptyFollowUp("timber"), office: "Sample forestry team", question: "What is covered?" });
  const invited = "Invited ministry officer";
  assert.equal(canViewReview(previous, invited), false);
  assert.equal(reviewForRole(previous, previous, invited), undefined);

  previous.assignedToInvitedOfficer = true;
  const input = structuredClone(previous);
  input.legal.status = "Verified by AGC";
  Object.assign(input.followUps[0], { reply: "Sample reply", source: "Sample guidance", office: "Other office", status: "Closed" });
  const result = reviewForRole(input, previous, invited);
  assert.equal(result.legal.status, "Not sent to AGC");
  assert.equal(result.followUps[0].office, "Sample forestry team");
  assert.equal(result.followUps[0].status, "Reply received");
  assert.equal(result.followUps[0].source, "Sample guidance");
});

test("only the simulated legal liaison can record or replace an AGC verification", () => {
  const draft = emptyReview("cptpp-20-13", "draft v2");
  const signedOff = { ...draft, legal: { status: "Verified by AGC", verifiedBy: "AGC reviewer", reference: "Sample reference", verifiedOn: "2026-12-30" } };
  assert.equal(reviewForRole(signedOff, draft, "PETRA officer").legal.status, "Not sent to AGC");
  assert.equal(reviewForRole(draft, signedOff, "PETRA officer").legal.status, "Verified by AGC");
  assert.equal(reviewForRole(signedOff, draft, "PETRA legal liaison").legal.status, "Verified by AGC");
});

test("an assessment carries its version, rating, offices and suggested questions into a sample record", () => {
  const assessment = {
    clauseId: "australia-eu-18-6",
    version: " Sample climate draft ",
    rating: "Amber",
    suggestions: [{ id: "climate", office: "NRES Climate Change Division", question: "Which NDC measures apply?" }],
  };
  const draft = draftFromAssessment(assessment);
  assert.equal(draft.clauseId, assessment.clauseId);
  assert.equal(draft.version, "Sample climate draft");
  assert.equal(draft.assessmentRating, "Amber");
  assert.deepEqual(draft.followUps, [{
    ...emptyFollowUp("assessment-climate"),
    office: "NRES Climate Change Division",
    question: "Which NDC measures apply?",
  }]);
  assert.equal(draft.legal.status, "Not sent to AGC");
});

test("reimporting the same version preserves replies, sources and verification while adding new Red guidance", () => {
  const initial = {
    clauseId: "meepa-12-9",
    version: "Sample draft v2",
    rating: "Amber",
    suggestions: [{ id: "timber", office: "Timber office", question: "How is origin verified?" }],
  };
  const stored = draftFromAssessment(initial);
  Object.assign(stored.followUps[0], { status: "Reply received", reply: "Sample reply", source: "Sample source" });
  stored.assignedToInvitedOfficer = true;
  stored.legal = { status: "Verified by AGC", verifiedBy: "Sample reviewer", reference: "Sample letter", verifiedOn: "2026-12-28" };
  const escalation = {
    ...initial,
    rating: "Red",
    suggestions: [...initial.suggestions, { id: "red-legal-review", office: "AGC", question: "Which wording conflicts?" }],
  };
  const result = draftFromAssessment(escalation, stored);
  assert.equal(result.assessmentRating, "Red");
  assert.equal(result.followUps.length, 2);
  assert.deepEqual(result.followUps[0], stored.followUps[0]);
  assert.deepEqual(result.legal, stored.legal);
  assert.equal(result.assignedToInvitedOfficer, true);
  assert.equal(draftFromAssessment(escalation, result).followUps.length, 2);
  const revised = draftFromAssessment({ ...escalation, version: "Sample draft v3" }, stored);
  assert.equal(revised.legal.status, "Not sent to AGC");
  assert.equal(revised.followUps[0].reply, "");
  assert.equal(revised.followUps[0].source, "");
});

test("only an exact clause and version match can reach the assessment and briefing", () => {
  const article = emptyReview("australia-eu-18-9", "sample v2");
  const excerpt = emptyReview("australia-eu-18-9:18.9(3)(a)", "sample v2");
  const next = emptyReview("australia-eu-18-9", "sample v3");
  const saved = [article, excerpt, next];
  assert.equal(findReviewForVersion(saved, article.clauseId, " sample v2 "), article);
  assert.equal(findReviewForVersion(saved, excerpt.clauseId, excerpt.version), excerpt);
  assert.equal(findReviewForVersion(saved, article.clauseId, "sample v3"), next);
  assert.equal(findReviewForVersion(saved, article.clauseId, "sample v4"), undefined);
  assert.equal(findReviewForVersion(saved, article.clauseId, "Sample v2"), undefined);
  assert.equal(findReviewForVersion(saved, article.clauseId, ""), undefined);
});

test("the briefing records replies, sources and pending actions and preserves the documented AGC status", () => {
  const review = emptyReview("cptpp-20-13", "sample v2");
  review.legal = {
    status: "Verified by AGC", verifiedBy: "Sample issuer",
    reference: "SAMPLE AGC 123", verifiedOn: "2026-12-28",
  };
  review.followUps.push({
    ...emptyFollowUp("one"), office: "Sample office 1", question: "Which provision applies?",
    reply: "Sample completed reply", source: "Sample source, page 4", status: "Closed",
  }, {
    ...emptyFollowUp("two"), office: "Sample office 2", question: "What evidence covers the gap?",
    dueDate: "2027-01-05",
  });
  const text = consultationRecordText(review).join("\n");
  for (const expected of [
    "Clause version: sample v2", "AGC review status: Verified by AGC", "AGC written reference: SAMPLE AGC 123",
    "Issued by: Sample issuer", "Verification date: 2026-12-28", "Open follow-ups: 1",
    "Saved reply: Sample completed reply", "Supporting source: Sample source, page 4",
    "Follow-up status: Awaiting reply", "Due date: 2027-01-05",
  ]) assert.ok(text.includes(expected), expected);
});

test("history records saved changes by simulated officer for each clause version", () => {
  const previous = emptyReview("meepa-12-9", "draft v1");
  previous.assignedToInvitedOfficer = true;
  previous.followUps.push({ ...emptyFollowUp("timber"), office: "Sample forestry team", question: "What is covered?" });
  const metadata = {
    id: "event-1", savedAt: "2026-12-30T01:30:00.000Z",
    actor: "Invited ministry officer A", role: "Invited ministry officer",
  };
  assert.deepEqual(recordReviewHistory(previous, previous, metadata).history, []);
  const input = structuredClone(previous);
  Object.assign(input.followUps[0], { reply: "Sample reply", source: "Sample source" });
  input.legal.status = "Verified by AGC";
  const recorded = recordReviewHistory(previous, reviewForRole(input, previous, metadata.role), metadata);
  assert.deepEqual(recorded.history, [{
    ...metadata,
    changes: [
      { subject: "Sample forestry team · What is covered?", field: "Reply", before: "", after: "Sample reply" },
      { subject: "Sample forestry team · What is covered?", field: "Supporting source", before: "", after: "Sample source" },
      { subject: "Sample forestry team · What is covered?", field: "Follow-up status", before: "Awaiting reply", after: "Reply received" },
    ],
  }]);
  const liaison = { ...metadata, id: "event-2", role: "PETRA legal liaison", actor: "PETRA legal liaison A" };
  const verified = structuredClone(recorded);
  Object.assign(verified.legal, {
    status: "Verified by AGC", reference: "SAMPLE-AGC-05", verifiedBy: "Sample AGC reviewer", verifiedOn: "2026-12-30",
  });
  const verifiedRecord = recordReviewHistory(recorded, verified, liaison);
  assert.deepEqual(verifiedRecord.history.map(({ id, actor }) => [id, actor]), [
    [metadata.id, metadata.actor], [liaison.id, liaison.actor],
  ]);
  assert.deepEqual(verifiedRecord.history[1].changes.map(({ field }) => field), [
    "AGC review status", "AGC written reference", "AGC verification issuer", "AGC verification date",
  ]);
  assert.deepEqual(recordReviewHistory(verifiedRecord, verifiedRecord, liaison).history, verifiedRecord.history);
  const newVersion = { ...emptyReview(previous.clauseId, "draft v2"), history: verifiedRecord.history };
  assert.deepEqual(recordReviewHistory(verifiedRecord, newVersion, liaison).history, []);
});
