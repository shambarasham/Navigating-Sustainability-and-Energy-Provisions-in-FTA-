"use client";

import { useState } from "react";
import type publishedClauses from "../data/clauses.json";
import type { AssessmentSource } from "./assessment-workflow";
import TreatyArticle from "./treaty-article";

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
  const [openArticles, setOpenArticles] = useState<string[]>([]);
  const agreements = [...new Set(clauses.map((clause) => clause.agreement))];
  const availableTopics = [...new Set(clauses.flatMap((clause) => clause.topics))].sort();
  const matchesSelection = (clause: (typeof clauses)[number]) =>
    (!agreement || clause.agreement === agreement) &&
    (!topic || clause.topics.includes(topic)) &&
    (!excerptsOnly || Boolean(clause.provisions?.length));
  const matchingArticles = clauses.filter(matchesSelection);
  const matchingCount = matchingArticles.length;

  const renderArticle = (clause: (typeof clauses)[number]) => (
    <details
      className="clause"
      key={clause.id}
      open={openArticles.includes(clause.id)}
      onToggle={(event) => {
        const isOpen = event.currentTarget.open;
        setOpenArticles((previous) => {
          if (previous.includes(clause.id) === isOpen) return previous;
          return isOpen ? [...previous, clause.id] : previous.filter((id) => id !== clause.id);
        });
      }}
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
        {openArticles.includes(clause.id) && <TreatyArticle article={clause.article} sourceUrl={clause.sourceUrl} />}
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
  );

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
      {agreements.map((name) => {
        const articles = matchingArticles.filter((clause) => clause.agreement === name);
        if (!articles.length) return null;
        const chapters = [...new Set(articles.map((clause) => clause.chapter))];
        return (
          <section className="agreement-group" aria-label={name} key={name}>
            <h3>{name} <small>{articles.length} {articles.length === 1 ? "article" : "articles"}</small></h3>
            {chapters.map((chapter) => (
              <div className="agreement-chapter" key={chapter}>
                <h4>{chapter}</h4>
                <div className="clause-list">
                  {articles.filter((clause) => clause.chapter === chapter).map(renderArticle)}
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}
