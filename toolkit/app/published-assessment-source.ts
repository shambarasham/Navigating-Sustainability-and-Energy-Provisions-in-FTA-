import type publishedClauses from "../data/clauses.json";
import type { AssessmentSource } from "./assessment-workflow";
import type { ArticleReference } from "./reference-document";
import { agreementName } from "./agreement-name";

type PublishedClause = (typeof publishedClauses)[number];
type Excerpt = NonNullable<PublishedClause["provisions"]>[number];

export function publishedAssessmentSource(clause: PublishedClause, references?: ArticleReference[], excerpt?: Excerpt): AssessmentSource {
  const text = excerpt ?? clause;
  return {
    id: excerpt ? `${clause.id}:${excerpt.article}` : clause.id,
    title: `${agreementName(clause.agreement)} · Article ${text.article}`,
    wording: text.wording,
    wordingLabel: excerpt ? "Treaty excerpt" : "Article summary",
    article: excerpt ? undefined : clause.article,
    topics: clause.topics,
    sourceUrl: text.sourceUrl,
    sourceStatus: clause.sourceStatus,
    references,
  };
}
