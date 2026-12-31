"use client";

import { useEffect, useState } from "react";
import { findReviewForVersion, pendingCount } from "./model";
import type { ClauseReview } from "./model";
import ReviewHistory from "./review-history";
import { readSampleReviews, sampleReviewsKey } from "./sample-records";

export function useSavedSampleConsultation(enabled: boolean, clauseId: string, version: string) {
  const [reviews, setReviews] = useState<ClauseReview[]>([]);
  useEffect(() => {
    if (!enabled) return;

    function refresh() {
      try {
        setReviews(readSampleReviews() ?? []);
      } catch {
        setReviews([]);
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === sampleReviewsKey || event.key === null) refresh();
    }
    function onVisibility() {
      if (document.visibilityState === "visible") refresh();
    }

    refresh();
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  return enabled ? findReviewForVersion(reviews, clauseId, version) : undefined;
}

export default function SavedConsultation({ review, version }: { review?: ClauseReview; version: string }) {
  return (
    <section className="saved-consultation" aria-label="Saved sample consultation">
      <h3>Saved sample consultation</h3>
      {review ? <>
        <p><strong>Clause version</strong> {review.version}</p>
        {review.assessmentRating && <p><strong>Saved follow-up rating</strong> {review.assessmentRating}</p>}
        <p><strong>AGC review status</strong> {review.legal.status}</p>
        {review.legal.status === "Verified by AGC" && (
          <dl className="review-findings">
            <dt>Written reference</dt><dd>{review.legal.reference}</dd>
            <dt>Issued by</dt><dd>{review.legal.verifiedBy}</dd>
            <dt>Verification date</dt><dd>{review.legal.verifiedOn}</dd>
          </dl>
        )}
        <p><strong>Open follow-ups</strong> {pendingCount(review)}</p>
        {review.followUps.map(({ id, office, question, dueDate, status, reply, source }) => (
          <article className="saved-consultation-item" key={id}>
            <h4>{office}</h4>
            <p>{question}</p>
            <dl className="review-findings">
              <dt>Follow-up status</dt><dd>{status}</dd>
              {dueDate && <><dt>Due date</dt><dd>{dueDate}</dd></>}
              {reply && <><dt>Saved reply</dt><dd>{reply}</dd></>}
              {source && <><dt>Supporting source</dt><dd>{source}</dd></>}
            </dl>
          </article>
        ))}
        <ReviewHistory review={review} />
      </> : <p>{version.trim() ? "No sample consultation record is saved for this clause version."
        : "Enter a clause version to display its saved consultation record."}</p>}
    </section>
  );
}
