import clauses from "../data/clauses.json";
import documents from "../data/references.json";
import articleReferences from "../data/article-references.json";
import ReferenceCatalogue from "./reference-catalogue";
import AssessmentWorkflow from "./assessment-workflow";

export default function ClauseBank() {
  const trackerDemo = process.env.FTA_TRACKER_DEMO === "1";
  return (
    <>
      <header className="masthead">
        <div className="shell masthead-inner">
          <a className="brand" href="#top">
            <span className="brand-mark" aria-hidden="true">FTA</span>
            <span>Negotiating Toolkit <small>Malaysia</small></span>
          </a>
          <nav className="site-nav" aria-label="Toolkit navigation">
            <a href="#workspace">Assessment workspace</a>
            <a href="#reference-documents">Reference catalogue</a>
            {trackerDemo && <a href="/consultation-tracker/">Consultation tracker</a>}
          </nav>
        </div>
      </header>
      <section className="hero" id="top" aria-labelledby="toolkit-title">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <h1 id="toolkit-title">Sustainability and Energy Provisions</h1>
            <p className="hero-description">Browse agreement text, check it against Malaysian measures, and draft a negotiating position.</p>
            <a className="hero-action" href="#workspace">Open assessment workspace</a>
          </div>
        </div>
      </section>
      <main className="shell" id="workspace">
        <AssessmentWorkflow clauses={clauses} documents={documents} references={articleReferences} trackerDemo={trackerDemo} />
        <details className="reference-drawer">
          <summary>Malaysian reference documents <span>{documents.length} sources</span></summary>
          <ReferenceCatalogue documents={documents} />
        </details>
      </main>
    </>
  );
}
