"use client";

import { useRef, useState } from "react";
import type publishedClauses from "../data/clauses.json";
import AssessmentForm from "./assessment-form";
import ClauseList from "./clause-list";
import ProposalForm from "./proposal-form";
import type { ArticleReference, ReferenceDocument } from "./reference-document";

export type AssessmentSource = {
  id: string;
  title: string;
  wording: string;
  wordingLabel: string;
  topics: string[];
  sourceUrl?: string;
  sourceStatus?: string;
  references?: ArticleReference[];
};

export default function AssessmentWorkflow({
  clauses,
  documents,
  references,
}: {
  clauses: typeof publishedClauses;
  documents: ReferenceDocument[];
  references: Record<string, ArticleReference[]>;
}) {
  const [source, setSource] = useState<AssessmentSource | null>(null);
  const dirty = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  function startAssessment(next: AssessmentSource) {
    const sameSource = source?.id === next.id &&
      source.wording === next.wording &&
      source.topics.join("\n") === next.topics.join("\n");
    if (sameSource) {
      heading.current?.focus();
      return;
    }
    if (dirty.current && !window.confirm("Start a new assessment? This will clear the current ratings, reasons, evidence and draft position.")) {
      return;
    }

    dirty.current = false;
    setSource(next);
  }

  return (
    <>
      {source && <AssessmentForm
        key={JSON.stringify([source.id, source.wording, source.topics])}
        source={source}
        documents={documents}
        heading={heading}
        onEdit={() => { dirty.current = true; }}
      />}
      <ProposalForm onAssess={startAssessment} />
      <ClauseList clauses={clauses} documents={documents} references={references} onAssess={startAssessment} />
    </>
  );
}
