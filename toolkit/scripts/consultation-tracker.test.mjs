import assert from "node:assert/strict";
import test from "node:test";
import {
  canViewReview, emptyFollowUp, emptyReview, overdueCount, pendingCount, reviewForRole, reviewProblem, upsertReview,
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
