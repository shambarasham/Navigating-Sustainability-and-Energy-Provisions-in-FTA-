import clauses from "../data/clauses.json";
import documents from "../data/references.json";
import articleReferences from "../data/article-references.json";
import ReferenceCatalogue from "./reference-catalogue";
import AssessmentWorkflow from "./assessment-workflow";

export default function ClauseBank() {
  return (
    <>
      <header className="masthead">
        <div className="shell">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><i /></span>
            <span>FTA Negotiating Toolkit</span>
          </div>
          <div className="hero">
            <div>
              <h1>Assess treaty clauses with evidence</h1>
              <p>Browse agreement text, check it against Malaysian measures, and draft a negotiating position.</p>
            </div>
            <a className="hero-reference" href="#reference-documents">Explore Malaysian references</a>
          </div>
        </div>
      </header>
      <main className="shell">
        <AssessmentWorkflow clauses={clauses} documents={documents} references={articleReferences} />
        <details className="reference-drawer">
          <summary>Malaysian reference documents <span>{documents.length} sources</span></summary>
          <ReferenceCatalogue documents={documents} />
        </details>
      </main>
    </>
  );
}
