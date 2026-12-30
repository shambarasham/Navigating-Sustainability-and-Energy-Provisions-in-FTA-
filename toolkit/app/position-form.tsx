"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import BriefingNote from "./briefing-note";
import type { AssessmentStep } from "./assessment-workflow";
import type { ObligationReview, SystemDisposition } from "./assessment-draft";
import ConsultationGuidance from "./consultation";
import type { ConsultationItems, ConsultationRating } from "./consultation";
import ObligationEvidence from "./obligation-evidence";
import { consultationRecordText } from "./consultation-tracker/model";
import type { ClauseReview } from "./consultation-tracker/model";

const fields = [
  { id: "response", label: "Proposed response", required: true },
  { id: "lead-reviewer", label: "Proposed lead reviewer", required: true },
  { id: "safeguards", label: "Suggested safeguards", required: false },
  { id: "other-agencies", label: "Other agencies to consult", required: false },
  { id: "questions", label: "Open questions", required: false },
] as const;
type Field = (typeof fields)[number]["id"];

const consultationFields = [
  ["official", "Confirmed office or focal point"],
  ["reply", "Reply or finding"],
  ["source", "Supporting source or reference"],
  ["openIssue", "Issue still open for review"],
] as const;
type ConsultationField = (typeof consultationFields)[number][0];

export default function PositionForm({
  step,
  sourceTitle,
  trackerHandoff,
  savedConsultation,
  assessmentText,
  disposition,
  obligationReview,
  consultation,
  consultationRating,
  onEdit,
  onStep,
  onSuccess,
}: {
  step: AssessmentStep;
  sourceTitle: string;
  trackerHandoff?: ReactNode;
  savedConsultation?: ClauseReview;
  assessmentText: string;
  disposition: SystemDisposition;
  obligationReview?: ObligationReview;
  consultation: ConsultationItems;
  consultationRating?: ConsultationRating;
  onEdit: () => void;
  onStep: (step: AssessmentStep) => void;
  onSuccess: () => void;
}) {
  const [values, setValues] = useState<Partial<Record<Field, string>>>({});
  const [consultationNotes, setConsultationNotes] = useState<Record<string, Partial<Record<ConsultationField, string>>>>({});
  const [attempted, setAttempted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step === 2) heading.current?.focus();
  }, [step]);

  function updateField(field: Field, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    onEdit();
  }

  function updateConsultation(id: string, field: ConsultationField, value: string) {
    setConsultationNotes((previous) => ({
      ...previous,
      [id]: { ...previous[id], [field]: value },
    }));
    onEdit();
  }

  function checkPosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = fields.find(({ id, required }) => required && !values[id]?.trim());
    if (missing) {
      setAttempted(true);
      document.getElementById(`position-${missing.id}`)?.focus();
      return;
    }
    setAttempted(false);
    onSuccess();
    onStep(3);
  }

  if (step === 3) {
    const positionText = fields.flatMap(({ id, label }) => {
      const value = values[id]?.trim();
      if (!value) return [];
      return [`${label}: ${value}`];
    });
    const consultationText = consultation.length ? [
      "", "Consultation and follow-up",
      `Follow-up rating: ${consultationRating}`,
      ...consultation.flatMap(({ id, finding, role, action, scope, references, contactUrl, question }) => [
        "", ...(finding ? [finding] : []), role, action,
        ...(scope ? [`Scope: ${scope}`] : []),
        ...references.map(({ label, url }) => `Reference: ${label}
${url}`),
        ...(contactUrl ? [`Official contact: ${contactUrl}`] : []),
        `Question to resolve: ${question}`,
        ...consultationFields.flatMap(([field, label]) => {
          const value = consultationNotes[id]?.[field]?.trim();
          return value ? [`${label}: ${value}`] : [];
        }),
        ...(!consultationNotes[id]?.reply?.trim() ? ["Consultation reply: Pending"] : []),
      ]),
    ] : [];
    const draftNotes = savedConsultation ? consultation.flatMap(({ id, role }) => {
      const notes = consultationFields.flatMap(([field, label]) => {
        const value = consultationNotes[id]?.[field]?.trim();
        return value ? [`${label}: ${value}`] : [];
      });
      return notes.length ? ["", role, ...notes] : [];
    }) : [];
    const followUpText = savedConsultation ? [
      ...consultationRecordText(savedConsultation),
      ...(draftNotes.length ? ["", "Additional notes in this draft", ...draftNotes] : []),
    ] : consultationText;
    return <BriefingNote text={["Draft for review", "", assessmentText, "", "Proposed position",
      ...positionText, ...followUpText].join("\n")}
      onBack={() => onStep(2)} />;
  }

  return (
    <section className="workflow-panel position-draft" aria-labelledby="position-heading" hidden={step !== 2}>
      <h2 ref={heading} id="position-heading" tabIndex={-1}>Draft a position</h2>
      <p>{sourceTitle}</p>
      {trackerHandoff}
      <div className="system-disposition">
        <strong>System disposition</strong> <span data-rating={disposition.status}>{disposition.label}</span>
        <p>{disposition.reason}</p>
        {obligationReview && <details>
          <summary>Review the treaty requirements and sources</summary>
          <ObligationEvidence review={obligationReview} />
        </details>}
      </div>
      <form onSubmit={checkPosition} noValidate>
        {fields.map(({ id, label, required }) => {
          const inputId = `position-${id}`;
          const invalid = attempted && required && !values[id]?.trim();
          const inputProps = {
            id: inputId,
            value: values[id] ?? "",
            required,
            "aria-invalid": invalid,
            "aria-describedby": invalid ? inputId + "-error" : undefined,
          };
          return (
            <div className="position-field" key={id}>
              <label htmlFor={inputId}>{label}{!required && <span> (optional)</span>}</label>
              {id === "lead-reviewer" ? (
                <input {...inputProps} type="text" onChange={(event) => updateField(id, event.target.value)} />
              ) : (
                <textarea {...inputProps} rows={id === "response" ? 4 : 2}
                  onChange={(event) => updateField(id, event.target.value)} />
              )}
              {invalid && <p className="proposal-error" id={inputId + "-error"}>
                {id === "response" ? "Enter a proposed response." : "Enter a proposed lead reviewer."}
              </p>}
            </div>
          );
        })}
        {consultationRating && <>
          <ConsultationGuidance items={consultation} rating={consultationRating} />
          <section className="consultation-record" aria-label="Record consultation">
            <h3>Record consultation</h3>
            <p>Add replies and sources as they become available. The briefing note shows any follow-up still pending.</p>
            {consultation.map(({ id, finding, role }, index) => (
              <fieldset className="proposal-topics" key={id}>
                <legend>{finding ? `${finding} · ${role}` : role}</legend>
                {consultationFields.map(([field, label]) => {
                  const inputId = `consultation-${index}-${field}`;
                  return <div className="position-field" key={field}>
                    <label htmlFor={inputId}>{label} <span>(optional)</span></label>
                    <textarea id={inputId} rows={2} value={consultationNotes[id]?.[field] ?? ""}
                      onChange={(event) => updateConsultation(id, field, event.target.value)} />
                  </div>;
                })}
              </fieldset>
            ))}
          </section>
        </>}
        <div className="position-actions">
          <button type="button" onClick={() => onStep(1)}>Back to assessment</button>
          <button className="proposal-button" type="submit">Review briefing note</button>
        </div>
        <p role="status" className={attempted ? "proposal-error" : "assessment-status"}>
          {attempted ? "Complete the highlighted fields." : ""}
        </p>
      </form>
    </section>
  );
}
