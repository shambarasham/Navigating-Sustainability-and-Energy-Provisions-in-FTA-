"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  canViewReview, demoActors, demoRoles, draftFromAssessment, emptyFollowUp, emptyReview, findReviewForVersion, followUpStatuses, legalStatuses, overdueCount, pendingCount,
  recordReviewHistory, reviewForRole, reviewKey, reviewProblem, upsertReview,
} from "./model";
import type { ClauseReview, DemoRole, FollowUp } from "./model";
import { sampleReviews } from "./samples";
import { assessmentReturnLink, readSampleReviews, sampleReviewsKey, saveSampleReviews } from "./sample-records";
import { discardAssessmentTransfer, readAssessmentTransfer } from "./assessment-transfer";
import ReviewHistory from "./review-history";
import { agreementName } from "../agreement-name";

type Clause = { id: string; agreement: string; article: string; title: string };
const filters = ["All records", "Open follow-ups", "Overdue follow-ups", "AGC review pending", "Verified by AGC"] as const;
type Filter = typeof filters[number];

function todayInMalaysia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"].map((key) => parts.find(({ type }) => type === key)?.value).join("-");
}

function matches(review: ClauseReview, filter: Filter, today: string) {
  switch (filter) {
    case "All records": return true;
    case "Open follow-ups": return pendingCount(review) > 0;
    case "Overdue follow-ups": return overdueCount(review, today) > 0;
    case "AGC review pending": return review.legal.status === "AGC review pending";
    case "Verified by AGC": return review.legal.status === "Verified by AGC" && !reviewProblem(review, today);
  }
}

const followUpInputs = [
  ["office", "Responsible office or focal point"],
  ["question", "Question to resolve"],
  ["reply", "Reply or resolution"],
  ["source", "Supporting source or official reference"],
] as const;

export default function TrackerDemo({ entries }: { entries: Clause[] }) {
  const agreements = [...new Set(entries.map(({ agreement }) => agreement))];
  const [reviews, setReviews] = useState<ClauseReview[]>([]);
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<DemoRole>("PETRA officer");
  const [actor, setActor] = useState(demoActors["PETRA officer"][0]);
  const [saving, setSaving] = useState(false);
  const [agreement, setAgreement] = useState("");
  const [filter, setFilter] = useState<Filter>("All records");
  const [draft, setDraft] = useState<ClauseReview>(() => emptyReview("", ""));
  const [notice, setNotice] = useState("");
  const [handoff, setHandoff] = useState<{ token: string; baseline: string | undefined }>();
  const today = todayInMalaysia();
  const invited = role === "Invited ministry officer";
  const liaison = role === "PETRA legal liaison";

  useEffect(() => {
    try {
      const saved = readSampleReviews();
      const initial = saved ?? sampleReviews(today);
      if (!saved) saveSampleReviews(initial);
      setReviews(initial);
      const params = new URLSearchParams(window.location.search);
      const token = params.get("assessment");
      if (token) {
        const assessment = readAssessmentTransfer(token);
        if (assessment && entries.some(({ id }) => id === assessment.clauseId)) {
          const existing = findReviewForVersion(initial, assessment.clauseId, assessment.version);
          setDraft(draftFromAssessment(assessment, existing));
          setHandoff({ token, baseline: JSON.stringify(existing) });
          document.getElementById("tracker-editor")?.focus();
        } else {
          setNotice("This sample assessment transfer is unavailable. Open it again from the assessment.");
        }
      } else {
        const clauseId = params.get("clause");
        if (clauseId && entries.some(({ id }) => id === clauseId)) {
          setDraft(initial.find((review) => review.clauseId === clauseId) ?? emptyReview(clauseId, ""));
        }
      }
    } catch {
      setNotice("Saved preview records could not be read.");
    } finally {
      setReady(true);
    }
  }, [entries, today]);

  function clearHandoff() {
    if (!handoff) return;
    discardAssessmentTransfer(handoff.token);
    setHandoff(undefined);
  }

  function changeFollowUp(id: string, patch: Partial<FollowUp>) {
    setDraft((previous) => ({
      ...previous,
      followUps: previous.followUps.map((followUp) => followUp.id === id ? { ...followUp, ...patch } : followUp),
    }));
  }

  function changeLegal(patch: Partial<ClauseReview["legal"]>) {
    setDraft((previous) => ({
      ...previous,
      legal: patch.status && patch.status !== "Verified by AGC"
        ? { ...emptyReview(previous.clauseId, previous.version).legal, status: patch.status }
        : { ...previous.legal, ...patch },
    }));
  }

  async function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (navigator.locks) {
        await navigator.locks.request(sampleReviewsKey, writeReview);
      } else {
        writeReview();
      }
    } catch {
      setNotice("The browser could not save the sample record.");
    } finally {
      setSaving(false);
    }
  }

  function writeReview() {
    const latest = readSampleReviews() ?? [];
    const nextDraft = { ...draft, version: draft.version.trim() };
    const stored = findReviewForVersion(latest, nextDraft.clauseId, nextDraft.version);
    const baseline = handoff ? handoff.baseline
      : JSON.stringify(findReviewForVersion(reviews, nextDraft.clauseId, nextDraft.version));
    if (JSON.stringify(stored) !== baseline) {
      setNotice("This record changed in another tab. Reload the tracker and reopen this version before saving.");
      return;
    }
    const review = reviewForRole(nextDraft, stored, role);
    if (!review) {
      setNotice("Open the assigned sample record before saving a reply.");
      return;
    }
    const problem = reviewProblem(review, today);
    if (problem) {
      setNotice(problem);
      return;
    }
    const recorded = recordReviewHistory(stored, review, {
      id: crypto.randomUUID(), savedAt: new Date().toISOString(), role, actor,
    });
    const next = upsertReview(latest, recorded);
    saveSampleReviews(next);
    setReviews(next);
    setDraft(recorded);
    clearHandoff();
    setNotice("Sample record saved.");
  }

  const activeRecord = findReviewForVersion(reviews, draft.clauseId, draft.version);
  const visible = reviews.flatMap((review) => {
    const clause = entries.find(({ id }) => id === review.clauseId);
    if (!clause || !canViewReview(review, role) || (agreement && clause.agreement !== agreement) || !matches(review, filter, today)) return [];
    return [{ review, clause }];
  });

  return (
    <>
      <section className="workflow-panel" aria-labelledby="tracker-records">
        <h2 id="tracker-records">Consultation records</h2>
        <div className="tracker-controls">
          <label>Sample role<select aria-label="Sample role" value={role} onChange={(event) => {
            clearHandoff();
            const nextRole = event.target.value as DemoRole;
            setRole(nextRole);
            setActor(demoActors[nextRole][0]);
            setDraft(emptyReview("", ""));
            setNotice("");
          }}>
            {demoRoles.map((value) => <option key={value}>{value}</option>)}
          </select></label>
          <label>Sample officer<select aria-label="Sample officer" value={actor} onChange={(event) => setActor(event.target.value)}>
            {demoActors[role].map((name) => <option key={name}>{name}</option>)}
          </select></label>
          <label>Agreement<select aria-label="Agreement" value={agreement} onChange={(event) => setAgreement(event.target.value)}>
            <option value="">All three agreements</option>
            {agreements.map((value) => <option key={value} value={value}>{agreementName(value)}</option>)}
          </select></label>
          <label>Show<select aria-label="Show" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
            {filters.map((value) => <option key={value}>{value}</option>)}
          </select></label>
        </div>
        {visible.length ? <div className="tracker-table"><table>
          <thead><tr><th>Clause and version</th><th>Assessment</th><th>Open</th><th>Overdue</th><th>Legal review</th><th>Record</th></tr></thead>
          <tbody>{visible.map(({ review, clause }) => <tr key={reviewKey(review)}>
            <td>{agreementName(clause.agreement)} · Article {clause.article} · {review.version}</td>
            <td>{review.assessmentRating ? <span data-rating={review.assessmentRating}>{review.assessmentRating}</span> : "—"}</td>
            <td>{pendingCount(review)}</td>
            <td>{overdueCount(review, today)}</td>
            <td>{review.legal.status}</td>
            <td><button type="button" onClick={() => {
              clearHandoff();
              setDraft(review);
              setNotice("");
              document.getElementById("tracker-editor")?.focus();
            }}>Open Article {clause.article}</button>{" "}
              <a href={assessmentReturnLink(review)} target="_blank" rel="noopener"
                aria-label={`Open assessment for Article ${clause.article}, ${review.version}`}>Assessment</a>
            </td>
          </tr>)}</tbody>
        </table></div> : <p>{ready ? "No sample records match these filters." : "Loading records…"}</p>}
      </section>
      <section className="workflow-panel" aria-labelledby="tracker-editor">
        <h2 id="tracker-editor" tabIndex={-1}>Edit consultation record</h2>
        <p>{invited ? "Open an assigned sample record to enter a reply and source." :
          "Give a revised clause a new version to keep its AGC review history separate."}</p>
        {handoff && <p>Version, rating and suggested follow-ups were brought over from the assessment. Review them before saving.</p>}
        {draft.assessmentRating && <p className="system-disposition">
          <strong>Assessment follow-up rating</strong> <span data-rating={draft.assessmentRating}>{draft.assessmentRating}</span>
        </p>}
        {(!invited || draft.clauseId) && <form onSubmit={saveReview}>
          <div className="tracker-controls">
            <label>Clause<select aria-label="Clause" value={draft.clauseId} required disabled={invited || !!handoff}
              onChange={(event) => { setDraft(emptyReview(event.target.value, "")); setNotice(""); }}>
              <option value="">Choose a clause</option>
              {agreements.map((name) => <optgroup key={name} label={agreementName(name)}>
                {entries.filter(({ agreement: value }) => value === name).map(({ id, article, title }) =>
                  <option key={id} value={id}>{article} · {title}</option>,
                )}
              </optgroup>)}
            </select></label>
            <label>Clause version<input required readOnly={invited || !!handoff} maxLength={100} value={draft.version} placeholder="e.g. Sample draft v2"
              onChange={(event) => {
                const version = event.target.value;
                setDraft((previous) => {
                  const existing = findReviewForVersion(reviews, previous.clauseId, version);
                  return existing ?? {
                    ...emptyReview(previous.clauseId, version),
                    followUps: previous.followUps.map(({ id, office, question }) => ({
                      ...emptyFollowUp(id), office, question,
                    })),
                  };
                });
              }} /></label>
          </div>
          {!invited && <label><input type="checkbox" checked={draft.assignedToInvitedOfficer}
            onChange={(event) => {
              const checked = event.target.checked;
              setDraft((previous) => ({ ...previous, assignedToInvitedOfficer: checked }));
            }} /> Assign this sample record to the invited officer</label>}
          {draft.followUps.map((followUp, index) =>
            <fieldset className="proposal-topics tracker-follow-up" key={followUp.id}>
              <legend>Follow-up {index + 1}</legend>
              {followUpInputs.map(([field, label]) => <div className="position-field" key={field}>
                <label htmlFor={`${followUp.id}-${field}`}>{label}</label>
                <textarea id={`${followUp.id}-${field}`} value={followUp[field]} rows={field === "reply" ? 3 : 2}
                  readOnly={invited && (field === "office" || field === "question" || followUp.status === "Closed")}
                  maxLength={field === "reply" ? 4000 : 1000}
                  onChange={(event) => changeFollowUp(followUp.id, { [field]: event.target.value })} />
              </div>)}
              <div className="tracker-controls">
                <label>Due date<input type="date" readOnly={invited} value={followUp.dueDate}
                  onChange={(event) => changeFollowUp(followUp.id, { dueDate: event.target.value })} /></label>
                <label>Follow-up status<select aria-label="Follow-up status" disabled={invited} value={followUp.status}
                  onChange={(event) => changeFollowUp(followUp.id, { status: event.target.value as FollowUp["status"] })}>
                  {followUpStatuses.map((value) => <option key={value}>{value}</option>)}
                </select></label>
              </div>
              {!invited && <button type="button" onClick={() => setDraft((previous) => ({
                ...previous,
                followUps: previous.followUps.filter(({ id }) => id !== followUp.id),
              }))}>Remove follow-up {index + 1}</button>}
            </fieldset>,
          )}
          {!invited && <button type="button" onClick={() => {
            const item = emptyFollowUp(crypto.randomUUID());
            setDraft((previous) => ({ ...previous, followUps: [...previous.followUps, item] }));
          }}>Add follow-up</button>}
          <fieldset className="proposal-topics tracker-follow-up">
            <legend>AGC review</legend>
            <p>Only the designated PETRA legal liaison can record verification from AGC’s written response.</p>
            <div className="tracker-controls">
              <label>AGC status<select aria-label="AGC status" value={draft.legal.status}
                disabled={invited || (!liaison && draft.legal.status === "Verified by AGC")}
                onChange={(event) => changeLegal({ status: event.target.value as ClauseReview["legal"]["status"] })}>
                {legalStatuses.map((value) => <option disabled={value === "Verified by AGC" && !liaison} key={value}>{value}</option>)}
              </select></label>
              {draft.legal.status === "Verified by AGC" && <>
                <label>Official AGC reference<input maxLength={300} readOnly={!liaison} value={draft.legal.reference}
                  onChange={(event) => changeLegal({ reference: event.target.value })} /></label>
                <label>Issued by<input maxLength={180} readOnly={!liaison} value={draft.legal.verifiedBy}
                  onChange={(event) => changeLegal({ verifiedBy: event.target.value })} /></label>
                <label>Verification date<input type="date" readOnly={!liaison} value={draft.legal.verifiedOn}
                  onChange={(event) => changeLegal({ verifiedOn: event.target.value })} /></label>
              </>}
            </div>
          </fieldset>
          <button className="proposal-button" type="submit" disabled={!ready || saving}>Save sample record</button>
          <p role="status">{notice}</p>
        </form>}
        {activeRecord && canViewReview(activeRecord, role) && <ReviewHistory review={activeRecord} />}
      </section>
    </>
  );
}
