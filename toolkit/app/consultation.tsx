import routing from "../data/consultation-routes.json";
import type { getAssessmentDraft } from "./assessment-draft";
import { officialReferenceUrl } from "./reference-document";

export type ConsultationRating = "Amber" | "Red";
type Reference = { label: string; url: string };
type Office = { role: string; contactUrl: string; contactLabel: string };
type Route = {
  id: string;
  finding: string;
  office: string;
  sources: string[];
  question: string;
  scope?: string;
};
type ConsultationItem = Pick<Route, "id" | "question" | "scope"> & {
  role: string;
  action: string;
  finding?: string;
  references: Reference[];
  contactUrl?: string;
  contactLabel?: string;
};
type AssessmentDraft = NonNullable<ReturnType<typeof getAssessmentDraft>>;

const offices: Record<string, Office> = routing.offices;
const sources: Record<string, Reference> = routing.sources;
const routes: Record<string, Route[]> = routing.routes;

function toConsultationItem(
  { id, finding, office, sources: sourceIds, question, scope }: Route,
  assessmentReferences: Reference[],
): ConsultationItem {
  return {
    ...offices[office],
    id,
    finding,
    action: "Consult the listed office for this finding",
    references: sourceIds.length ? sourceIds.map((sourceId) => sources[sourceId]) : assessmentReferences,
    question,
    scope,
  };
}

export function getConsultationItems(
  sourceId: string,
  rating: ConsultationRating,
  draft?: AssessmentDraft,
  treatyUrl?: string,
): ConsultationItem[] {
  const [articleId] = sourceId.split(":");
  const articleRoutes = [...(routes[sourceId] ?? [])];
  if (sourceId !== articleId) articleRoutes.push(...(routes[articleId] ?? []));
  const assessmentReferences = draft?.passages.map(({ document, locator, pdfPage, supportLabel }) => ({
    label: `${document.title}, ${locator} (${supportLabel.toLowerCase()} in the assessment)`,
    url: officialReferenceUrl(document, pdfPage),
  })) ?? [];
  if (treatyUrl && !assessmentReferences.length) {
    assessmentReferences.push({ label: "Treaty provision (confirm any applicable domestic measure)", url: treatyUrl });
  }

  const items = articleRoutes.map((route) => toConsultationItem(route, assessmentReferences));
  if (!items.length) {
    const unresolved = draft?.obligationReview?.requirements.filter(({ status }) => status !== "Supported") ?? [];
    items.push(...unresolved.map(({ title, reviewer, toResolve }) => ({
      id: title,
      finding: title,
      role: reviewer,
      action: "Verify the responsible office before consultation",
      references: assessmentReferences,
      question: toResolve,
    })));
  }

  if (!items.length) {
    items.push({
      id: "identify-authority",
      role: "Responsible authority to confirm",
      action: "Check the evidence first",
      references: assessmentReferences,
      question: draft?.gap ?? "Which Malaysian instrument applies, which section governs it, and who administers it in the relevant jurisdiction?",
    });
  }

  if (rating === "Red") {
    items.push({
      id: "red-legal-review",
      ...offices.agc,
      finding: "Verify the material conflict and negotiating response",
      action: "Refer for legal verification before recommending that the clause proceed",
      references: [sources.legal, ...assessmentReferences],
      question: "Which treaty paragraph and operative Malaysian provision conflict, and within what jurisdiction? Could narrower wording, an exception or a reservation resolve the conflict, or should the clause be held or redlined? Identify the confirmed evidence and coordinate the proposed response with MITI through the lead ministry.",
    });
  }
  return items;
}

export type ConsultationItems = ReturnType<typeof getConsultationItems>;

export default function ConsultationGuidance({
  items,
  rating,
}: {
  items: ConsultationItems;
  rating: ConsultationRating;
}) {
  return (
    <section className="consultation-guidance" aria-label="Who to consult">
      <h3>Who to consult</h3>
      {rating === "Red" && <p><strong>Red follow-up:</strong> Confirm the conflicting wording and domestic provision with the responsible office, then route the issue through the lead ministry’s legal adviser.</p>}
      <p>Use the applicable instrument, section and jurisdiction to confirm the responsible office. If the official directory lists only the office, ask it to nominate a focal point.</p>
      {items.map(({ id, finding, role, action, references, scope, contactUrl, contactLabel, question }) => (
        <details key={id} open={id === items[0].id || undefined}>
          <summary>{finding && <>{finding} · </>}{role}</summary>
          <dl className="review-findings">
            <dt>Next action</dt><dd>{action}</dd>
            {scope && <><dt>Scope</dt><dd>{scope}</dd></>}
            {references.length > 0 && <>
              <dt>Legal, policy and treaty references</dt>
              <dd><ul>{references.map(({ label, url }) => (
                <li key={label}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>
              ))}</ul></dd>
            </>}
            <dt>Question to resolve</dt><dd>{question}</dd>
          </dl>
          {contactUrl && <p><a href={contactUrl} target="_blank" rel="noopener noreferrer">{contactLabel}</a></p>}
        </details>
      ))}
      <p>Check an official document first when it can answer the question. Consult the implementing body for practice, the policy division for policy choices, and use the legal review process for treaty interpretation.</p>
    </section>
  );
}
