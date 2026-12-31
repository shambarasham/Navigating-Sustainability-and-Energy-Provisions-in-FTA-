import Image from "next/image";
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
            <span>LEADERISE-PRESTIJ <small>[CERTIFIED PUBLIC SECTOR SUSTAINABILITY CONSULTANT]</small></span>
          </a>
          <nav className="site-nav" aria-label="Toolkit navigation">
            <a href="#workspace">Clause bank</a>
            <a href="#reference-documents">Reference catalogue</a>
            {trackerDemo && <a href="/consultation-tracker/">Consultation tracker</a>}
          </nav>
        </div>
      </header>
      <section className="hero" id="top" aria-labelledby="toolkit-title">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <h1 id="toolkit-title">Free Trade Agreement Toolkit</h1>
            <p className="hero-subtitle">Sustainability and Energy Provisions</p>
            <a className="hero-action" href="#workspace">Browse clauses</a>
          </div>
        </div>
      </section>
      <section className="programme" aria-label="LEADERISE-PRESTIJ programme">
        <div className="shell programme-inner">
          <p className="programme-name">CPS-SC</p>
          <div className="programme-logos">
            <Image src="/images/leaderise-prestij-logos.webp" width={830} height={126} unoptimized
              alt="Programme logos: Malaysian coat of arms, Sunway University, Sunway Business School, Asian Strategy & Leadership Institute, and Jeffrey Cheah Foundation." />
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
