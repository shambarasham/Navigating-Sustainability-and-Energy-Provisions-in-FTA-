import assessments from "../data/clause-assessments.json";
import indexedPassages from "../data/assessment-passages.json";
import type { ArticleReference, ReferenceDocument } from "./reference-document";

type Assessment = {
  evidence: {
    passageId: string;
    level: keyof typeof supportLabels;
    relevance: string;
  }[];
  finding: string;
  gap: string;
  energySecurity?: string;
  acceptable?: boolean;
};

const supportLabels = {
  direct: "Direct support for this element",
  partial: "Partial support",
  context: "Context only",
};

// The build validates the imported evidence levels and passage IDs.
const assessmentById = assessments as Record<string, Assessment>;
const passageById: Record<string, ArticleReference & { summary: string }> = indexedPassages;

export function getAssessmentDraft(sourceId: string, documents: ReferenceDocument[]) {
  if (!Object.hasOwn(assessmentById, sourceId)) return undefined;
  const assessment = assessmentById[sourceId];
  const passages = assessment.evidence.map(({ passageId, level, relevance }) => {
    const passage = passageById[passageId];
    const document = documents.find((item) => item.id === passage.referenceId)!;
    return { id: passageId, document, ...passage, level, supportLabel: supportLabels[level], relevance };
  });
  const disposition = assessment.acceptable ? "Green" : "Amber";
  return {
    disposition,
    label: assessment.acceptable ? "Acceptable" : "Needs review",
    finding: assessment.finding,
    gap: assessment.gap,
    passages,
    checks: [
      { rating: disposition, reason: assessment.finding },
      { rating: "Amber", reason: assessment.gap },
      {
        rating: "Amber",
        reason: passages.length
          ? "Confirm how the cited measures are implemented and which authorities are responsible."
          : "Identify the implementing authority and obtain evidence of its procedures or capability.",
      },
      {
        rating: assessment.energySecurity ? "Amber" : "Not applicable",
        reason: assessment.energySecurity ?? "No direct energy supply or reliability effect identified in the wording reviewed.",
      },
      {
        rating: "Amber",
        reason: "The indexed passages do not quantify costs, benefits or competitiveness effects for this clause.",
      },
    ],
  };
}
