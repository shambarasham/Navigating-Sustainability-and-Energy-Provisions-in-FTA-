"use client";

import { useEffect, useRef, useState } from "react";
import type publishedClauses from "../data/clauses.json";
import AssessmentForm from "./assessment-form";
import ClauseList from "./clause-list";
import ProposalForm from "./proposal-form";
import { publishedAssessmentSource } from "./published-assessment-source";
import type { ArticleReference, ReferenceDocument } from "./reference-document";

export type AssessmentSource = {
  id: string;
  title: string;
  wording: string;
  wordingLabel: string;
  topics: string[];
  sourceUrl?: string;
  sourceStatus?: string;
  article?: string;
  references?: ArticleReference[];
};

const stepLabels = ["Choose a clause", "Assess the clause", "Draft a position", "Review and copy"] as const;
export type AssessmentStep = 0 | 1 | 2 | 3;

const stepRequirements = [
  "Choose a treaty article in the clause bank or paste a proposal to begin.",
  "Complete the assessment ratings and reasons, then select Continue to draft.",
  "Enter a proposed response and lead reviewer, then select Review briefing note.",
] as const;

export default function AssessmentWorkflow({
  clauses,
  documents,
  references,
  trackerDemo = false,
}: {
  clauses: typeof publishedClauses;
  documents: ReferenceDocument[];
  references: Record<string, ArticleReference[]>;
  trackerDemo?: boolean;
}) {
  const [source, setSource] = useState<AssessmentSource | null>(null);
  const [initialTrackerVersion, setInitialTrackerVersion] = useState<string>();
  const [step, setStep] = useState<AssessmentStep>(0);
  const [assessmentReady, setAssessmentReady] = useState(false);
  const [positionReady, setPositionReady] = useState(false);
  const [showProposal, setShowProposal] = useState(false);
  const dirty = useRef(false);
  const chooseHeading = useRef<HTMLHeadingElement>(null);
  const hasNavigated = useRef(false);
  const prerequisiteHeading = useRef<HTMLHeadingElement>(null);
  const furthestStep = !source ? 0 : !assessmentReady ? 1 : !positionReady ? 2 : 3;
  const prerequisite = step > furthestStep && furthestStep !== 3 ? stepRequirements[furthestStep] : undefined;

  useEffect(() => {
    if (step === 0 && hasNavigated.current) chooseHeading.current?.focus();
    if (prerequisite) prerequisiteHeading.current?.focus();
  }, [step, prerequisite]);

  useEffect(() => {
    if (!trackerDemo || !window.location.hash.startsWith("#assessment?")) return;
    const params = new URLSearchParams(window.location.hash.slice("#assessment?".length));
    const version = params.get("version")?.trim();
    const [articleId, excerptId] = (params.get("clause") ?? "").split(":");
    const clause = clauses.find(({ id }) => id === articleId);
    if (!version || version.length > 100 || !clause) return;
    const excerpt = clause.provisions?.find(({ article }) => article === excerptId);
    if (excerptId && !excerpt) return;

    setInitialTrackerVersion(version);
    setSource(publishedAssessmentSource(clause, references[clause.id], excerpt));
    hasNavigated.current = true;
    setStep(1);
  }, [clauses, references, trackerDemo]);

  function moveTo(next: AssessmentStep) {
    hasNavigated.current = true;
    setStep(next);
  }

  function startAssessment(next: AssessmentSource) {
    const sameSource = source?.id === next.id &&
      source.wording === next.wording &&
      source.topics.join("\n") === next.topics.join("\n");
    if (sameSource) {
      moveTo(1);
      return;
    }
    if (dirty.current && !window.confirm("Start a new assessment? This will clear the current ratings, evidence, consultation notes and draft position.")) {
      return;
    }

    dirty.current = false;
    setAssessmentReady(false);
    setPositionReady(false);
    setInitialTrackerVersion(undefined);
    setSource(next);
    moveTo(1);
  }

  return (
    <>
      <nav className="workflow-steps" aria-label="Assessment steps">
        {stepLabels.map((label, index) => (
          <button className="workflow-step" key={label} type="button"
            aria-current={step === index ? "step" : undefined}
            onClick={() => moveTo(index as AssessmentStep)}>
            <span className="step-number" aria-hidden="true">{index + 1}</span>{label}
          </button>
        ))}
      </nav>
      {prerequisite && (
        <section className="workflow-panel" aria-labelledby="prerequisite-heading">
          <h2 ref={prerequisiteHeading} id="prerequisite-heading" tabIndex={-1}>{stepLabels[step]}</h2>
          <p>{prerequisite}</p>
          <button type="button" className="proposal-button" onClick={() => moveTo(furthestStep)}>
            {stepLabels[furthestStep]}
          </button>
        </section>
      )}
      <section className="workflow-panel" aria-labelledby="choose-heading" hidden={step !== 0}>
        <header className="screen-header">
          <h2 id="choose-heading" ref={chooseHeading} tabIndex={-1}>Choose a clause</h2>
          <p className="intro">Choose an agreement to browse its articles, or paste your own wording.</p>
        </header>
        <div className="source-tools">
          <div className="source-switch" aria-label="Clause source" role="group">
            <button type="button" aria-pressed={!showProposal} aria-controls="published-source"
              onClick={() => setShowProposal(false)}>Clause bank</button>
            <button type="button" aria-pressed={showProposal} aria-controls="pasted-source"
              onClick={() => setShowProposal(true)}>Paste a proposal</button>
          </div>
        </div>
        <div id="published-source" hidden={showProposal}>
          <ClauseList clauses={clauses} documents={documents} references={references} onAssess={startAssessment} />
        </div>
        <div id="pasted-source" hidden={!showProposal}>
          <ProposalForm onAssess={startAssessment} />
        </div>
      </section>
      {source && <AssessmentForm
        key={JSON.stringify([source.id, source.wording, source.topics])}
        source={source}
        documents={documents}
        step={prerequisite ? 0 : step}
        trackerDemo={trackerDemo}
        initialTrackerVersion={initialTrackerVersion}
        onStep={moveTo}
        onAssessmentReady={setAssessmentReady}
        onPositionReady={setPositionReady}
        onEdit={() => { dirty.current = true; }}
      />}
    </>
  );
}
