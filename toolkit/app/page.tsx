import clauses from "../data/clauses.json";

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
        <p className="intro">Select a published clause to see its wording and official source.</p>
        <div className="clause-list">
          {clauses.map((clause) => (
            <details className="clause" key={clause.id}>
              <summary>
                <span className="article">{clause.agreement} · Article {clause.article}</span>
                <span className="title">{clause.title}</span>
              </summary>
              <section className="clause-details" aria-label="Clause details">
                <ul className="tags" aria-label="Topics">
                  {clause.topics.map((topic) => <li key={topic}>{topic}</li>)}
                </ul>
                <p className="wording-label">
                  {clause.wordingKind === "excerpt" ? "Treaty excerpt" : "Treaty wording"}
                </p>
                <blockquote>{clause.wording}</blockquote>
                <a href={clause.sourceUrl} target="_blank" rel="noopener">
                  Open official treaty PDF <span>(new tab)</span>
                </a>
              </section>
            </details>
          ))}
        </div>
      </main>
    </>
  );
}
