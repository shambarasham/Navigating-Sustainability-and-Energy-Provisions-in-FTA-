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
            <Image className="brand-emblem" src="/images/jata-negara.webp" width={224} height={175} unoptimized
              alt="Jata Negara, Malaysia’s coat of arms" />
            <span>LEADERISE-PRESTIJ <small>[CERTIFIED PUBLIC SECTOR SUSTAINABILITY CONSULTANT]</small></span>
          </a>
          <nav className="site-nav" aria-label="Toolkit navigation">
            <a href="#workspace">Clause bank</a>
            <a href="#reference-documents">Reference catalogue</a>
            <a href={trackerDemo ? "/consultation-tracker/" :
              "https://ftatoolkit1-git-preview-consultation-tra-70fd39-pathfinder-4f21.vercel.app/consultation-tracker/"} target="_blank" rel="noopener">
              Consultation tracker <small className="nav-note">Sample preview</small>
            </a>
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
