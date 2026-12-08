import type { ObligationReview } from "./assessment-draft";
import { officialReferenceUrl, ReferenceLink } from "./reference-document";

const citationLabels: Record<string, string> = {
  support: "Supporting evidence",
  context: "Context only",
  conflict: "Evidence of conflict",
};

export function obligationBriefingText(review: ObligationReview) {
  return [
    "",
    "Review by treaty requirement",
    `Scope: ${review.scope}`,
    ...review.requirements.flatMap(({ title, locator, status, finding, citations, reviewer, toResolve }) => [
      "",
      `${title} · ${locator} · ${status}`,
      finding,
      ...citations.flatMap(({ document, locator: sourceLocator, pdfPage, role, version, coverage, summary }) => [
        `${citationLabels[role]}: ${document.title} · ${document.kind}`,
        `${version} · ${sourceLocator}${pdfPage ? ` · PDF page ${pdfPage}` : ""}`,
        summary,
        `Coverage: ${coverage}`,
        officialReferenceUrl(document, pdfPage),
      ]),
      `Who to consult: ${reviewer}`,
      `What to confirm or do next: ${toResolve}`,
    ]),
  ];
}

export default function ObligationEvidence({ review }: { review: ObligationReview }) {
  return (
    <div className="obligation-evidence">
      <p>{review.scope}</p>
      {review.requirements.map(({ title, locator, status, finding, citations, reviewer, toResolve }) => (
        <section className="obligation-finding" key={title}>
          <h4>{title}</h4>
          <p className="reference-meta">{locator} · <strong>{status}</strong></p>
          <p>{finding}</p>
          {citations.length > 0 && <ul className="reference-list">
            {citations.map(({ passageId, document, locator: sourceLocator, pdfPage, role, version, coverage, summary }) => (
              <ReferenceLink key={passageId} document={document} locator={sourceLocator} pdfPage={pdfPage}>
                <p><strong>{citationLabels[role]}</strong> · {version}</p>
                <p>{summary}</p>
                <p><strong>Coverage</strong> {coverage}</p>
              </ReferenceLink>
            ))}
          </ul>}
          <dl className="review-findings">
            <dt>Who to consult</dt><dd>{reviewer}</dd>
            <dt>What to confirm or do next</dt><dd>{toResolve}</dd>
          </dl>
        </section>
      ))}
    </div>
  );
}
