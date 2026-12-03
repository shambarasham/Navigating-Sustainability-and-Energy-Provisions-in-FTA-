"use client";

import { useState } from "react";
import type publishedClauses from "../data/clauses.json";
import type { AssessmentSource } from "./assessment-workflow";

import { ReferenceLink } from "./reference-document";
import type { ArticleReference, ReferenceDocument } from "./reference-document";

export default function ClauseList({
  clauses,
  documents,
  references,
  onAssess,
}: {
  clauses: typeof publishedClauses;
  documents: ReferenceDocument[];
  references: Record<string, ArticleReference[]>;
  onAssess: (source: AssessmentSource) => void;
}) {
  const documentById = new Map(documents.map((document) => [document.id, document]));
  const [topic, setTopic] = useState("");
  const [agreement, setAgreement] = useState("");
  const [excerptsOnly, setExcerptsOnly] = useState(false);
  const agreements = [...new Set(clauses.map((clause) => clause.agreement))];
  const availableTopics = [...new Set(clauses.flatMap((clause) => clause.topics))].sort();
  const matchesSelection = (clause: (typeof clauses)[number]) =>
    (!agreement || clause.agreement === agreement) &&
    (!topic || clause.topics.includes(topic)) &&
    (!excerptsOnly || Boolean(clause.provisions?.length));
  const matchingCount = clauses.filter(matchesSelection).length;

  return (
    <>
      <div className="clause-filter">
        <label htmlFor="clause-agreement">Agreement</label>
        <select
          id="clause-agreement"
          value={agreement}
          onChange={(event) => setAgreement(event.target.value)}
        >
          <option value="">All agreements</option>
          {agreements.map((item) => <option key={item}>{item}</option>)}
        </select>
        <label htmlFor="clause-topic">Filter by topic</label>
        <select
          id="clause-topic"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
        >
          <option value="">All topics</option>
          {availableTopics.map((item) => <option key={item}>{item}</option>)}
        </select>
        <label className="excerpt-filter">
          <input type="checkbox" checked={excerptsOnly}
            onChange={(event) => setExcerptsOnly(event.target.checked)} />
          With treaty excerpts
        </label>
        <p role="status">{matchingCount} {matchingCount === 1 ? "article" : "articles"}</p>
      </div>
      {matchingCount === 0 && <p>No articles match these filters.</p>}
      <div className="clause-list">
        {clauses.map((clause) => (
          <details
            className="clause"
            key={clause.id}
            hidden={!matchesSelection(clause)}
          >
            <summary>
              <span className="article">{clause.agreement} · Article {clause.article}</span>
              <span className="title">{clause.title}</span>
            </summary>
            <section className="clause-details" aria-label="Clause details">
              <p className="chapter">{clause.chapter}</p>
              {clause.sourceStatus && <p>{clause.sourceStatus}</p>}
              <ul className="tags" aria-label="Topics">
                {clause.topics.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className="wording-label">Article summary</p>
              <p className="article-summary">{clause.wording}</p>
              <a href={clause.sourceUrl} target="_blank" rel="noopener">
                Open full article in official treaty PDF <span>(new tab)</span>
              </a>
              <button className="proposal-button assessment-start" type="button" onClick={() => onAssess({
                id: clause.id,
                title: `${clause.agreement} · Article ${clause.article}`,
                wording: clause.wording,
                wordingLabel: "Article summary",
                topics: clause.topics,
                sourceUrl: clause.sourceUrl,
                sourceStatus: clause.sourceStatus,
                references: references[clause.id],
              })}>Assess article</button>
              {clause.provisions?.map((provision) => (
                <div className="provision" key={provision.article}>
                  <p className="wording-label">Treaty excerpt · Article {provision.article}</p>
                  <blockquote>{provision.wording}</blockquote>
                  <a href={provision.sourceUrl} target="_blank" rel="noopener">
                    Open provision in official treaty PDF <span>(new tab)</span>
                  </a>
                  <button className="proposal-button assessment-start" type="button" onClick={() => onAssess({
                    id: `${clause.id}:${provision.article}`,
                    title: `${clause.agreement} · Article ${provision.article}`,
                    wording: provision.wording,
                    wordingLabel: "Treaty excerpt",
                    topics: clause.topics,
                    sourceUrl: provision.sourceUrl,
                    sourceStatus: clause.sourceStatus,
                    references: references[clause.id],
                  })}>Assess provision</button>
                </div>
              ))}
              {references[clause.id] && (
                <section className="article-references" aria-label="Malaysian references">
                  <h3>Malaysian references</h3>
                  <ul className="reference-list">
                    {references[clause.id].map(({ referenceId, locator, pdfPage }) => {
                      const document = documentById.get(referenceId);
                      return document && <ReferenceLink key={referenceId} document={document}
                        locator={locator} pdfPage={pdfPage} />;
                    })}
                  </ul>
                </section>
              )}
            </section>
          </details>
        ))}
      </div>
    </>
  );
}
