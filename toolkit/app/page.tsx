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
          <p>Sustainability and Energy</p>
          <p className="product">FTA Negotiating Toolkit</p>
        </div>
      </header>
      <main className="shell">
        <h1>Clause bank</h1>
        <p className="intro">Browse the CPTPP Environment and MEEPA Trade and Sustainable Development chapters, and compare them with the Australia–EU FTA’s provisional Energy and Resources and Trade and Sustainable Development chapters.</p>
        <p className="reference-jump"><a href="#reference-documents">Browse Malaysian reference documents</a></p>
        <AssessmentWorkflow clauses={clauses} documents={documents} references={articleReferences} />
        <ReferenceCatalogue documents={documents} />
      </main>
    </>
  );
}
