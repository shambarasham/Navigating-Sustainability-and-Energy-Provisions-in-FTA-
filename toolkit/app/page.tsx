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
            <h1>FTA Negotiating Toolkit</h1>
          </div>
        </div>
      </header>
      <main className="shell">
        <AssessmentWorkflow clauses={clauses} documents={documents} references={articleReferences} />
        <details className="reference-drawer">
          <summary>Malaysian reference documents</summary>
          <ReferenceCatalogue documents={documents} />
        </details>
      </main>
    </>
  );
}
