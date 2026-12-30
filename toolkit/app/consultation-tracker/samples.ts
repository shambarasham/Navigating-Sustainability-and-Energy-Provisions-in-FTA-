import { emptyFollowUp, emptyReview } from "./model";
import type { ClauseReview } from "./model";

export function sampleReviews(today: string): ClauseReview[] {
  const lastWeek = new Date(today + "T00:00:00Z");
  lastWeek.setUTCDate(lastWeek.getUTCDate() - 7);
  const energy = emptyReview("australia-eu-12-4", "Sample draft v1");
  energy.followUps.push({
    ...emptyFollowUp("sample-electricity"),
    office: "Suruhanjaya Tenaga · electricity tariffs",
    question: "Which tariff decisions and customer categories are covered by the published schedules?",
    dueDate: lastWeek.toISOString().slice(0, 10),
  });

  const forestry = emptyReview("meepa-12-9", "Sample draft v2");
  forestry.assignedToInvitedOfficer = true;
  forestry.followUps.push({
    ...emptyFollowUp("sample-timber"),
    office: "Malaysian Timber Industry Board",
    question: "Which records confirm the scope of the timber legality scheme?",
    dueDate: today,
    reply: "Sample reply: The office has identified the guidance and will confirm coverage of re-exports.",
    source: "Sample technical note TSD-02, paragraph 4",
    status: "Reply received",
  });
  forestry.legal.status = "AGC review pending";

  const environment = emptyReview("cptpp-20-13", "Sample draft v3");
  environment.followUps.push({
    ...emptyFollowUp("sample-biodiversity"),
    office: "NRES · Biodiversity and Forestry Management Division",
    question: "Which biodiversity measures are relevant to the sample assessment?",
    reply: "Sample reply: The division confirmed the reference used in the exercise.",
    source: "Sample biodiversity briefing ENV-03, page 2",
    status: "Closed",
  });
  environment.legal = {
    status: "Verified by AGC",
    reference: "SAMPLE-AGC-003",
    verifiedOn: today,
    verifiedBy: "Sample AGC reviewer",
  };

  return [energy, forestry, environment];
}
