import assessments from "../data/clause-assessments.json";
import indexedPassages from "../data/assessment-passages.json";
import obligationReviews from "../data/obligation-reviews.json";
import { obligationDisposition } from "./obligation-disposition.mjs";
import type { ArticleReference, ReferenceDocument } from "./reference-document";

export const assessmentChecks = [
  ["commitments", "Existing commitments", "How does the wording fit Malaysia’s existing commitments?"],
  ["policy", "Policy space", "Could the wording limit Malaysia’s choices under current or planned policies?"],
  ["implementation", "Ability to implement", "Can the responsible authorities put the provision into practice?"],
  ["energy", "Energy security", "Could the provision affect energy supply, reliability or transition plans?"],
  ["economics", "Economic impact", "What costs, benefits or competitiveness effects could follow?"],
] as const;

type Check = {
  rating: "Green" | "Amber" | "Red" | "Evidence needed" | "Not applicable";
  reason: string;
  passages?: string[];
};

const dispositionLabels = {
  Green: "Green · Proceed within reviewed scope",
  Amber: "Amber · Hold for review",
  Red: "Red · Do not proceed as written",
} as const;

export type SystemDisposition = {
  status: keyof typeof dispositionLabels;
  label: (typeof dispositionLabels)[keyof typeof dispositionLabels];
  reason: string;
};

export const unassessedProposal: SystemDisposition = {
  status: "Amber",
  label: dispositionLabels.Amber,
  reason: "No verified passages are mapped to this proposal. Check the wording against applicable Malaysian laws and policies before deciding whether to accept it.",
};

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
  review: {
    requirement: string;
    action: string;
    decisionReason?: string;
    checks?: Partial<Record<(typeof assessmentChecks)[number][0], Check>>;
  };
};

const supportLabels = {
  direct: "Direct support for this element",
  partial: "Partial support",
  context: "Context only",
};

// The build validates the imported evidence levels and passage IDs.
const assessmentById = assessments as Record<string, Assessment>;
const passageById: Record<string, ArticleReference & { summary: string }> = indexedPassages;

function getObligationReview(sourceId: string, documents: ReferenceDocument[]) {
  const reviews: Record<string, (typeof obligationReviews)[keyof typeof obligationReviews]> = obligationReviews;
  const review = reviews[sourceId];
  if (!review) return undefined;
  return {
    ...review,
    requirements: review.requirements.map((requirement) => ({
      ...requirement,
      citations: requirement.citations.flatMap((citation) => {
        const passage = passageById[citation.passageId];
        const document = documents.find(({ id }) => id === passage?.referenceId);
        return document ? [{ ...citation, ...passage, document }] : [];
      }),
    })),
  };
}

export type ObligationReview = NonNullable<ReturnType<typeof getObligationReview>>;

export function getAssessmentDraft(sourceId: string, documents: ReferenceDocument[]) {
  if (!Object.hasOwn(assessmentById, sourceId)) return undefined;
  const assessment = assessmentById[sourceId];
  const passages = assessment.evidence.map(({ passageId, level, relevance }) => {
    const passage = passageById[passageId];
    const document = documents.find((item) => item.id === passage.referenceId)!;
    return { id: passageId, document, ...passage, level, supportLabel: supportLabels[level], relevance };
  });
  const hasSupport = passages.some(({ level }) => level !== "context");
  const defaults: Record<(typeof assessmentChecks)[number][0], Check> = {
    commitments: {
      rating: assessment.acceptable ? "Green" : hasSupport ? "Amber" : "Evidence needed",
      reason: assessment.finding,
      passages: passages.map(({ id }) => id),
    },
    policy: { rating: "Evidence needed", reason: "The mapped material does not establish how this provision would affect Malaysia’s regulatory choices." },
    implementation: { rating: "Evidence needed", reason: "Verify the responsible authorities, territorial coverage and records of how the measure operates." },
    energy: assessment.energySecurity
      ? { rating: "Evidence needed", reason: assessment.energySecurity }
      : { rating: "Not applicable", reason: "No direct supply or reliability issue was identified in the wording reviewed." },
    economics: { rating: "Evidence needed", reason: "Obtain evidence of costs, benefits or competitiveness effects for the affected sectors before rating economic impact." },
  };
  const checks = assessmentChecks.map(([key]) => {
    const check = assessment.review.checks?.[key] ?? defaults[key];
    return {
      rating: check.rating,
      reason: check.reason,
      citations: passages.filter(({ id }) => check.passages?.includes(id)),
    };
  });
  const obligationReview = getObligationReview(sourceId, documents);
  const decision = obligationReview && obligationDisposition(obligationReview.requirements);
  const decisiveRequirement = decision && obligationReview?.requirements[decision.decisiveIndex];
  const red = checks.find(({ rating }) => rating === "Red");
  const status = decision?.status ?? (red ? "Red" : assessment.acceptable ? "Green" : "Amber");
  const pilotReason = decisiveRequirement
    ? `${decisiveRequirement.title}. ${decisiveRequirement.finding}`
    : "The mapped Malaysian sources support each material requirement within this review’s scope.";
  const outcome: SystemDisposition = {
    status,
    label: dispositionLabels[status],
    reason: decision ? pilotReason : red?.reason ?? assessment.review.decisionReason ?? (hasSupport
      ? "The available sources address parts of the wording. Confirm the material gaps below before clearing the provision."
      : "The indexed documents do not establish sufficient support to accept this wording. Resolve the evidence gaps below before accepting it."),
  };
  return {
    outcome,
    obligationReview,
    finding: assessment.finding,
    gap: assessment.gap,
    requirement: assessment.review.requirement,
    action: assessment.review.action,
    passages,
    checks,
  };
}
