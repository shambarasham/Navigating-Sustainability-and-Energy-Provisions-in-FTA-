"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import BriefingNote from "./briefing-note";
import type { AssessmentStep } from "./assessment-workflow";

const dispositions = [
  ["Green", "Acceptable"],
  ["Amber", "Needs review"],
  ["Red", "Redline"],
] as const;

const fields = [
  { id: "disposition", label: "Overall disposition", required: true },
  { id: "response", label: "Proposed response", required: true },
  { id: "lead-reviewer", label: "Proposed lead reviewer", required: true },
  { id: "safeguards", label: "Suggested safeguards", required: false },
  { id: "other-agencies", label: "Other agencies to consult", required: false },
  { id: "questions", label: "Open questions", required: false },
] as const;
type Field = (typeof fields)[number]["id"];

export default function PositionForm({
  step,
  sourceTitle,
  assessmentText,
  suggestedDisposition,
  onEdit,
  onStep,
  onSuccess,
}: {
  step: AssessmentStep;
  sourceTitle: string;
  assessmentText: string;
  suggestedDisposition?: string;
  onEdit: () => void;
  onStep: (step: AssessmentStep) => void;
  onSuccess: () => void;
}) {
  const [edits, setEdits] = useState<Partial<Record<Field, string>>>({});
  const values = { disposition: suggestedDisposition, ...edits };
  const [attempted, setAttempted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step === 2) heading.current?.focus();
  }, [step]);

  function updateField(field: Field, value: string) {
    setEdits((previous) => ({ ...previous, [field]: value }));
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
      if (id === "disposition") {
        const meaning = dispositions.find(([rating]) => rating === value)?.[1];
        return [`${label}: ${value} · ${meaning}`];
      }
      return [`${label}: ${value}`];
    });
    return <BriefingNote text={["Draft for review", "", assessmentText, "", "Proposed position", ...positionText].join("\n")}
      onBack={() => onStep(2)} />;
  }

  return (
    <section className="workflow-panel position-draft" aria-labelledby="position-heading" hidden={step !== 2}>
      <h2 ref={heading} id="position-heading" tabIndex={-1}>Draft a position</h2>
      <p>{sourceTitle}</p>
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
              {id === "disposition" ? (
                <select {...inputProps} data-rating={values[id]}
                  onChange={(event) => updateField(id, event.target.value)}>
                  <option value="">Select a disposition</option>
                  {dispositions.map(([rating, meaning]) => (
                    <option key={rating} value={rating}>{rating} · {meaning}</option>
                  ))}
                </select>
              ) : id === "lead-reviewer" ? (
                <input {...inputProps} type="text" onChange={(event) => updateField(id, event.target.value)} />
              ) : (
                <textarea {...inputProps} rows={id === "response" ? 4 : 2}
                  onChange={(event) => updateField(id, event.target.value)} />
              )}
              {invalid && <p className="proposal-error" id={inputId + "-error"}>
                {id === "disposition" ? "Select an overall disposition." :
                  id === "response" ? "Enter a proposed response." : "Enter a proposed lead reviewer."}
              </p>}
            </div>
          );
        })}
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
