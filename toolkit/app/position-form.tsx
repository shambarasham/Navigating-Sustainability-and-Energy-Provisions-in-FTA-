"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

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
  visible,
  sourceTitle,
  onEdit,
  onBack,
}: {
  visible: boolean;
  sourceTitle: string;
  onEdit: () => void;
  onBack: () => void;
}) {
  const [values, setValues] = useState<Partial<Record<Field, string>>>({});
  const [attempted, setAttempted] = useState(false);
  const [complete, setComplete] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (visible) heading.current?.focus();
  }, [visible]);

  function updateField(field: Field, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setComplete(false);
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
    setComplete(true);
  }

  return (
    <section className="position-draft" aria-labelledby="position-heading" hidden={!visible}>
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
          <button type="button" onClick={onBack}>Back to assessment</button>
          <button className="proposal-button" type="submit">Check draft position</button>
        </div>
        <p role="status" className={attempted ? "proposal-error" : "assessment-status"}>
          {complete ? "Draft position ready." : attempted ? "Complete the highlighted fields." : ""}
        </p>
      </form>
    </section>
  );
}
