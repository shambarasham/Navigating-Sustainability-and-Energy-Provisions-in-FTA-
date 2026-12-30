"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, MouseEvent } from "react";
import type { AssessmentSource, AssessmentStep } from "./assessment-workflow";
import { ReferenceLink, officialReferenceUrl } from "./reference-document";
import PositionForm from "./position-form";
import ObligationEvidence, { obligationBriefingText } from "./obligation-evidence";
import type { ReferenceDocument } from "./reference-document";
import { assessmentChecks as checks, getAssessmentDraft, unassessedProposal } from "./assessment-draft";
import ConsultationGuidance, { getConsultationItems } from "./consultation";
import type { ConsultationRating } from "./consultation";
import TreatyArticle from "./treaty-article";
import { prepareAssessmentTransfer } from "./consultation-tracker/assessment-transfer";
import SavedConsultation, { useSavedSampleConsultation } from "./consultation-tracker/saved-consultation";

const ratings = ["Green", "Amber", "Red", "Evidence needed"] as const;

export default function AssessmentForm({
  source,
  documents,
  step,
  trackerDemo,
  initialTrackerVersion,
  onStep,
  onAssessmentReady,
  onPositionReady,
  onEdit,
}: {
  source: AssessmentSource;
  documents: ReferenceDocument[];
  step: AssessmentStep;
  trackerDemo: boolean;
  initialTrackerVersion?: string;
  onStep: (step: AssessmentStep) => void;
  onAssessmentReady: (ready: boolean) => void;
  onPositionReady: (ready: boolean) => void;
  onEdit: () => void;
}) {
  const suggestion = useMemo(() => getAssessmentDraft(source.id, documents), [source.id, documents]);
  const [results, setResults] = useState(() => checks.map((_, index) => {
    const check = initialTrackerVersion ? suggestion?.checks[index] : undefined;
    return { rating: check?.rating ?? "", reason: check?.reason ?? "" };
  }));
  const [evidenceNote, setEvidenceNote] = useState("");
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [nextReference, setNextReference] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [generated, setGenerated] = useState(Boolean(initialTrackerVersion && suggestion));
  const [clauseVersion, setClauseVersion] = useState(initialTrackerVersion ?? "Sample draft v1");
  const [trackerNotice, setTrackerNotice] = useState("");
  const [showWording, setShowWording] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const draft = generated ? suggestion : undefined;
  const disposition = suggestion?.outcome ?? unassessedProposal;
  const officerFlag = results.some(({ rating }) => rating === "Red") ? "Red"
    : results.some(({ rating }) => rating === "Amber") ? "Amber" : undefined;
  const consultationRating: ConsultationRating | undefined =
    disposition.status === "Red" || officerFlag === "Red" ? "Red"
      : disposition.status === "Amber" || officerFlag === "Amber" ? "Amber" : undefined;
  const consultation = consultationRating
    ? getConsultationItems(source.id, consultationRating, suggestion, source.sourceUrl)
    : [];
  const showSampleConsultation = trackerDemo && Boolean(source.sourceUrl);
  const savedConsultation = useSavedSampleConsultation(showSampleConsultation, source.id, clauseVersion);
  const showTrackerHandoff = showSampleConsultation && consultationRating && (generated || officerFlag);
  const trackerHandoff = showSampleConsultation && (
    <div className="tracker-handoff">
      <label htmlFor="assessment-clause-version">Clause version</label>
      <input id="assessment-clause-version" maxLength={100} value={clauseVersion}
        onChange={(event) => { setClauseVersion(event.target.value); setTrackerNotice(""); }} />
      <p>Use a new version label when the clause wording changes.</p>
      {showTrackerHandoff && <a href="/consultation-tracker/" target="_blank" rel="noopener"
        onClick={openTracker}>Open sample tracker with this assessment</a>}
      {trackerNotice && <p role="alert">{trackerNotice}</p>}
    </div>
  );
  const completedChecks = results.filter(({ rating, reason }) => rating && reason.trim()).length;

  useEffect(() => {
    if (step === 1) heading.current?.focus();
  }, [step]);

  function openTracker(event: MouseEvent<HTMLAnchorElement>) {
    const version = clauseVersion.trim();
    if (!version || !consultationRating) {
      event.preventDefault();
      setTrackerNotice("Enter a clause version before opening the tracker.");
      document.getElementById("assessment-clause-version")?.focus();
      return;
    }
    try {
      event.currentTarget.href = prepareAssessmentTransfer({
        clauseId: source.id,
        version,
        rating: consultationRating,
        suggestions: consultation.map(({ id, role, question }) => ({ id, office: role, question })),
      });
    } catch {
      event.preventDefault();
      setTrackerNotice("This browser could not prepare the sample transfer.");
    }
  }

  function invalidateAssessment() {
    onEdit();
    onAssessmentReady(false);
    onPositionReady(false);
  }

  function generateAssessment() {
    if (!suggestion) return;
    setResults((previous) => previous.map((result, index) => ({
      rating: result.rating || suggestion.checks[index].rating,
      reason: result.reason.trim() ? result.reason : suggestion.checks[index].reason,
    })));
    setGenerated(true);
    setAttempted(false);
    invalidateAssessment();
  }

  function updateResult(index: number, field: "rating" | "reason", value: string) {
    setResults((previous) => previous.map((result, position) =>
      index === position ? { ...result, [field]: value } : result,
    ));
    invalidateAssessment();
  }

  function checkAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstMissing = results.findIndex(({ rating, reason }) => !rating || !reason.trim());
    if (firstMissing >= 0) {
      setAttempted(true);
      const missingField = results[firstMissing].rating ? "reason" : "rating";
      document.getElementById(`assessment-${missingField}-${firstMissing}`)?.focus();
      return;
    }
    setAttempted(false);
    if (suggestion) setGenerated(true);
    onAssessmentReady(true);
    onStep(2);
  }

  const evidenceReferences = evidenceIds.flatMap((id) => {
    const document = documents.find((item) => item.id === id);
    if (!document) return [];
    const reference = source.references?.find((item) => item.referenceId === id);
    return [{ document, reference }];
  });

  const relatedReferences = draft ? (source.references ?? []).flatMap((reference) => {
    if (draft.passages.some((passage) => passage.referenceId === reference.referenceId)) return [];
    const document = documents.find(({ id }) => id === reference.referenceId);
    return document ? [{ document, reference }] : [];
  }) : [];
  const followUpReferences = relatedReferences.filter(({ document }) => !evidenceIds.includes(document.id));

  const assessmentText = [
    source.title,
    `Topics: ${source.topics.join(", ")}`,
    ...(source.sourceStatus ? [source.sourceStatus] : []),
    ...(source.sourceUrl ? [`Official treaty source: ${source.sourceUrl}`] : []),
    "",
    source.wordingLabel,
    source.wording,
    "",
    "Assessment",
    `System disposition: ${disposition.label}`,
    ...(showSampleConsultation && clauseVersion.trim() ? [`Sample clause version: ${clauseVersion.trim()}`] : []),
    `Reason for recommendation: ${disposition.reason}`,
    ...checks.flatMap(([, name], index) => [
      `${name}: ${results[index].rating} — ${results[index].reason.trim()}`,
      ...(draft?.checks[index].citations.map(({ document, locator, pdfPage }) =>
        `Source for suggested check: ${document.title} · ${locator}\n${officialReferenceUrl(document, pdfPage)}`,
      ) ?? []),
    ]),
    ...(draft ? [
      "",
      `What the provision calls for: ${draft.requirement}`,
      draft.finding,
      `Follow-up: ${draft.gap}`,
      `Negotiating next step: ${draft.action}`,
      ...(draft.obligationReview ? obligationBriefingText(draft.obligationReview) : []),
      "", "Malaysian laws, policies and measures checked",
      ...(draft.passages.length ? draft.passages.map(({ document, locator, pdfPage, summary, supportLabel, relevance }) =>
        [
          `${document.title} (${document.kind} · ${document.publisher}) · ${locator}`,
          `What the source says: ${summary}`,
          `${supportLabel}: ${relevance}`,
          officialReferenceUrl(document, pdfPage),
        ].join("\n")
      ) : ["No verified Malaysian passage is mapped to this clause."]),
    ] : []),
    ...(evidenceNote.trim() ? ["", "Evidence notes", evidenceNote.trim()] : []),
    ...(evidenceReferences.length ? [
      "", "Malaysian references",
      ...evidenceReferences.map(({ document, reference }) => {
        const locator = reference?.locator ? ` · ${reference.locator}` : "";
        return `${document.title} (${document.publisher})${locator}
${officialReferenceUrl(document, reference?.pdfPage)}`;
      }),
    ] : []),
    ...(followUpReferences.length ? [
      "", "Related catalogue references for follow-up",
      ...followUpReferences.map(({ document, reference }) =>
        `${document.title} (${document.publisher}) · ${reference.locator}\n${officialReferenceUrl(document, reference.pdfPage)}`
      ),
    ] : []),
  ].join("\n");

  return (
    <>
      <section className="workflow-panel assessment" aria-labelledby="assessment-heading" hidden={step !== 1}>
        <div className={draft ? "assessment-grid" : undefined}>
          <header className="assessment-summary screen-header">
            <h2 ref={heading} id="assessment-heading" tabIndex={-1}>Assess the clause</h2>
            <h3>{source.title}</h3>
            {source.sourceStatus && <p>{source.sourceStatus}</p>}
            <ul className="tags" aria-label="Assessment topics">
              {source.topics.map((topic) => <li key={topic}>{topic}</li>)}
            </ul>
            <p className="wording-label">{source.wordingLabel}</p>
            <p className="proposal-wording">{source.wording}</p>
            {source.article && source.sourceUrl && (
              <details className="assessment-treaty" onToggle={(event) => setShowWording(event.currentTarget.open)}>
                <summary>Read the full article</summary>
                {showWording && <TreatyArticle article={source.article} sourceUrl={source.sourceUrl} />}
              </details>
            )}
            {source.sourceUrl && <p><a href={source.sourceUrl} target="_blank" rel="noopener">
              Open official treaty PDF (new tab)
            </a></p>}
            {suggestion && !draft && <button className="proposal-button assessment-start" type="button"
              onClick={generateAssessment}>Generate assessment</button>}
            {step === 1 && trackerHandoff}
            {step === 1 && showSampleConsultation &&
              <SavedConsultation review={savedConsultation} version={clauseVersion} />}
          </header>
          {draft && <aside className="assessment-context" aria-labelledby="evidence-draft-heading">
            <h3 id="evidence-draft-heading">Evidence-based assessment</h3>
            <p role="status"><strong>System disposition</strong> <span data-rating={disposition.status}>{disposition.label}</span></p>
            <dl className="review-findings">
              <dt>What the provision calls for</dt><dd>{draft.requirement}</dd>
              <dt>Why this outcome</dt><dd>{disposition.reason}</dd>
              <dt>What Malaysian measures cover</dt><dd>{draft.finding}</dd>
              <dt>What to verify</dt><dd>{draft.gap}</dd>
              <dt>Negotiating next step</dt><dd>{draft.action}</dd>
            </dl>
            {consultationRating && <ConsultationGuidance items={consultation} rating={consultationRating} />}
            {draft.obligationReview && <>
              <h4>Review by treaty requirement</h4>
              <ObligationEvidence review={draft.obligationReview} />
            </>}
            <p>
              <a href="#reference-documents">Browse the Malaysian reference catalogue</a>.
            </p>
            {draft.passages.length ? <>
              <h4>Malaysian laws, policies and measures checked</h4>
              <ul className="reference-list">
                {draft.passages.map(({ id, document, locator, pdfPage, summary, level, supportLabel, relevance }) =>
                  <ReferenceLink key={id} document={document} locator={locator} pdfPage={pdfPage}>
                    <p><strong>What the source says</strong> {summary}</p>
                    <p><strong className="evidence-support" data-support={level}>{supportLabel}</strong> {relevance}</p>
                  </ReferenceLink>
                )}
              </ul>
            </> : <p>No verified Malaysian passage is mapped to this clause.</p>}
            {relatedReferences.length > 0 && <>
              <h4>Related documents for follow-up</h4>
              <ul className="reference-list">
                {relatedReferences.map(({ document, reference }) =>
                  <ReferenceLink key={document.id} document={document} locator={reference.locator}
                    pdfPage={reference.pdfPage} />
                )}
              </ul>
            </>}
          </aside>}
          <form className="assessment-ratings" onSubmit={checkAssessment} noValidate>
            {!suggestion && <div className="system-disposition">
              <strong>System disposition</strong> <span data-rating={disposition.status}>{disposition.label}</span>
              <p>{disposition.reason}</p>
            </div>}
            {!draft && (!suggestion || officerFlag) && consultationRating &&
              <ConsultationGuidance items={consultation} rating={consultationRating} />}
            <div className="checks-overview">
              <div className="checks-heading">
                <h3>Assessment checks</h3>
                <span>{completedChecks} of {checks.length} complete</span>
              </div>
              <progress value={completedChecks} max={checks.length} aria-label="Completed assessment checks" />
              <ul className="rating-legend" aria-label="Rating meanings">
                <li data-rating="Green"><strong>Green</strong> No material concern</li>
                <li data-rating="Amber"><strong>Amber</strong> Follow-up needed</li>
                <li data-rating="Red"><strong>Red</strong> Material concern</li>
                <li data-rating="Evidence needed"><strong>Evidence needed</strong> Insufficient information</li>
              </ul>
            </div>
            {checks.map(([, name, prompt], index) => {
              const { rating, reason } = results[index];
              const ratingId = `assessment-rating-${index}`;
              const reasonId = `assessment-reason-${index}`;
              const missingRating = attempted && !rating;
              const missingReason = attempted && !reason.trim();
              return (
                <fieldset className="proposal-topics assessment-check" key={name}>
                  <legend>{name}</legend>
                  <p>{prompt}</p>
                  <label htmlFor={ratingId}>Rating</label>
                  <select id={ratingId} value={rating} required data-rating={rating}
                    aria-invalid={missingRating}
                    aria-describedby={missingRating ? ratingId + "-error" : undefined}
                    onChange={(event) => updateResult(index, "rating", event.target.value)}>
                    <option value="">Select a rating</option>
                    {ratings.map((option) => <option key={option}>{option}</option>)}
                    {name === "Energy security" && <option>Not applicable</option>}
                  </select>
                  {missingRating && <p className="proposal-error" id={ratingId + "-error"}>Select a rating.</p>}
                  <label htmlFor={reasonId}>Reason</label>
                  <textarea id={reasonId} value={reason} rows={2} required
                    aria-invalid={missingReason}
                    aria-describedby={missingReason ? reasonId + "-error" : undefined}
                    onChange={(event) => updateResult(index, "reason", event.target.value)} />
                  {missingReason && <p className="proposal-error" id={reasonId + "-error"}>Enter a reason.</p>}
                  {draft && draft.checks[index].citations.length > 0 && (
                    <details className="check-citations">
                      <summary>Sources for the suggested rating</summary>
                      <ul className="reference-list">
                        {draft.checks[index].citations.map(({ id, document, locator, pdfPage }) =>
                          <ReferenceLink key={id} document={document} locator={locator} pdfPage={pdfPage} />,
                        )}
                      </ul>
                    </details>
                  )}
                </fieldset>
              );
            })}
            <fieldset className="proposal-topics assessment-check">
              <legend>Evidence (optional)</legend>
              <label htmlFor="assessment-evidence-note">Evidence notes</label>
              <textarea id="assessment-evidence-note" rows={3} value={evidenceNote}
                onChange={(event) => { setEvidenceNote(event.target.value); onEdit(); }} />
              <label htmlFor="assessment-reference">Malaysian reference</label>
              <div className="assessment-reference-picker">
                <select id="assessment-reference" value={nextReference}
                  onChange={(event) => setNextReference(event.target.value)}>
                  <option value="">Select a reference</option>
                  {documents.filter((document) => !evidenceIds.includes(document.id)).map((document) => (
                    <option key={document.id} value={document.id}>{document.title}</option>
                  ))}
                </select>
                <button type="button" disabled={!nextReference} onClick={() => {
                  setEvidenceIds((previous) => [...previous, nextReference]);
                  setNextReference("");
                  onEdit();
                }}>Add reference</button>
              </div>
              <ul className="reference-list assessment-evidence">
                {evidenceReferences.map(({ document, reference }) => {
                  return <ReferenceLink key={document.id} document={document} locator={reference?.locator}
                    pdfPage={reference?.pdfPage}>
                    <button type="button" aria-label={`Remove ${document.title}`} onClick={() => {
                      setEvidenceIds((previous) => previous.filter((item) => item !== document.id));
                      onEdit();
                    }}>Remove</button>
                  </ReferenceLink>;
                })}
              </ul>
            </fieldset>
            <div className="position-actions">
              <button type="button" onClick={() => onStep(0)}>Back to clause selection</button>
              <button className="proposal-button" type="submit">Continue to draft</button>
            </div>
            <p role="status" className={attempted ? "proposal-error" : "assessment-status"}>
              {attempted ? "Complete the highlighted ratings and reasons." : ""}
            </p>
            <p className="proposal-note">Your assessment and draft position stay on this page until you refresh or close it.</p>
          </form>
        </div>
      </section>
      <PositionForm step={step} sourceTitle={source.title} assessmentText={assessmentText}
        trackerHandoff={step === 2 ? trackerHandoff : undefined}
        savedConsultation={savedConsultation}
        disposition={disposition} obligationReview={draft?.obligationReview} consultation={consultation}
        consultationRating={consultationRating} onStep={onStep}
        onSuccess={() => onPositionReady(true)}
        onEdit={() => { onPositionReady(false); onEdit(); }} />
    </>
  );
}
