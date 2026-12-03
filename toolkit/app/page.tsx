import clauses from "../data/clauses.json";
import ClauseList from "./clause-list";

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
        <p className="intro">Browse the CPTPP Environment and MEEPA Trade and Sustainable Development chapters.</p>
        <ClauseList clauses={clauses} />
      </main>
    </>
  );
}
