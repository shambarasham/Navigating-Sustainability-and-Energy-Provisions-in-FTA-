import type { ClauseReview } from "./model";

export const sampleReviewsKey = "fta-toolkit-consultation-demo-v1";

export function readSampleReviews(): ClauseReview[] | undefined {
  const stored = localStorage.getItem(sampleReviewsKey);
  if (stored === null) return;
  const reviews: unknown = JSON.parse(stored);
  if (!Array.isArray(reviews)) throw new Error("Invalid sample consultation records");
  return reviews;
}

export function saveSampleReviews(reviews: ClauseReview[]) {
  localStorage.setItem(sampleReviewsKey, JSON.stringify(reviews));
}

export function assessmentReturnLink({ clauseId, version }: Pick<ClauseReview, "clauseId" | "version">) {
  return `/#assessment?${new URLSearchParams({ clause: clauseId, version })}`;
}
