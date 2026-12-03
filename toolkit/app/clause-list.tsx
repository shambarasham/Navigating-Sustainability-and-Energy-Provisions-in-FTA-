"use client";

import { useState } from "react";
import type publishedClauses from "../data/clauses.json";

export default function ClauseList({ clauses }: { clauses: typeof publishedClauses }) {
  const [topic, setTopic] = useState("");
  const availableTopics = [...new Set(clauses.flatMap((clause) => clause.topics))].sort();
  const matchingCount = topic
    ? clauses.filter((clause) => clause.topics.includes(topic)).length
    : clauses.length;

  return (
    <>
      <div className="clause-filter">
        <label htmlFor="clause-topic">Filter by topic</label>
        <select
          id="clause-topic"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
        >
          <option value="">All topics</option>
          {availableTopics.map((item) => <option key={item}>{item}</option>)}
        </select>
        <p role="status">{matchingCount} {matchingCount === 1 ? "clause" : "clauses"}</p>
      </div>
      <div className="clause-list">
        {clauses.map((clause) => (
          <details
            className="clause"
            key={clause.id}
            hidden={topic !== "" && !clause.topics.includes(topic)}
          >
            <summary>
              <span className="article">{clause.agreement} · Article {clause.article}</span>
              <span className="title">{clause.title}</span>
            </summary>
            <section className="clause-details" aria-label="Clause details">
              <p className="chapter">{clause.chapter}</p>
              <ul className="tags" aria-label="Topics">
                {clause.topics.map((item) => <li key={item}>{item}</li>)}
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
    </>
  );
}
