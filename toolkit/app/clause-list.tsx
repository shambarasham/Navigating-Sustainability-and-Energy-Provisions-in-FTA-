"use client";

import { useState } from "react";
import type publishedClauses from "../data/clauses.json";
import type { AssessmentSource } from "./assessment-workflow";
import TreatyArticle from "./treaty-article";
import { agreementName } from "./agreement-name";

import { ReferenceLink } from "./reference-document";
import type { ArticleReference, ReferenceDocument } from "./reference-document";

const agreementStyles: Record<string, { colour: string; scope: string }> = {
  CPTPP: { colour: "teal", scope: "Environment" },
  MEEPA: { colour: "blue", scope: "Trade and sustainable development" },
  "Australia–EU FTA": { colour: "violet", scope: "Energy, resources and sustainable development" },
};

function searchTerms(text: string) {
  return text.trim().toLowerCase().split(/[^\p{L}\p{N}.]+/u).filter(Boolean);
}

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
  const [query, setQuery] = useState("");
  const [excerptsOnly, setExcerptsOnly] = useState(false);
  const [openArticles, setOpenArticles] = useState<string[]>([]);
  const agreements = [...new Set(clauses.map((clause) => clause.agreement))];
  const availableTopics = [...new Set(clauses.flatMap((clause) => clause.topics))].sort();
  const terms = searchTerms(query);
  const matchesSelection = (clause: (typeof clauses)[number]) => {
    if ((agreement && clause.agreement !== agreement) || (topic && !clause.topics.includes(topic)) ||
        (excerptsOnly && !clause.provisions?.length)) return false;
    if (!terms.length) return true;
    const text = [clause.article, clause.title, clause.agreement, agreementName(clause.agreement), clause.wording,
      ...clause.topics, ...(clause.provisions ?? []).map((provision) => provision.article)];
    const words = searchTerms(text.join(" "));
    return terms.every((term) => words.some((word) => word.includes(term)));
  };
  const matchingArticles = clauses.filter(matchesSelection);
  const matchingCount = matchingArticles.length;
  const isFiltered = Boolean(agreement || topic || excerptsOnly || query);

  function clearFilters() {
    setQuery("");
    setTopic("");
    setAgreement("");
    setExcerptsOnly(false);
  }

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
        <span className="clause-identity">
          <span className="article">Article {clause.article}</span>
          <span className="title">{clause.title}</span>
        </span>
        <span className="clause-chevron" aria-hidden="true" />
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
          title: `${agreementName(clause.agreement)} · Article ${clause.article}`,
          wording: clause.wording,
          wordingLabel: "Article summary",
          article: clause.article,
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
              title: `${agreementName(clause.agreement)} · Article ${provision.article}`,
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
      <div className="bank-discovery" data-agreement-colour={agreementStyles[agreement]?.colour}>
        <div className="agreement-selector" role="group" aria-label="Agreement">
          {agreements.map((name) => (
            <button className="agreement-tile" type="button" key={name}
              data-agreement-colour={agreementStyles[name]?.colour} aria-pressed={agreement === name}
              onClick={() => setAgreement(agreement === name ? "" : name)}>
              <span className="agreement-name">{agreementName(name)}</span>
              <span className="agreement-scope">{agreementStyles[name]?.scope}</span>
              <span className="agreement-count">{clauses.filter(({ agreement }) => agreement === name).length} articles</span>
            </button>
          ))}
        </div>
        <div className="bank-controls">
          <div className="bank-search">
            <label htmlFor="clause-search">Search articles</label>
            <input id="clause-search" type="search" placeholder="Article number, title or keyword"
              value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="bank-topic">
            <label htmlFor="clause-topic">Filter by topic</label>
            <select id="clause-topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
              <option value="">All topics</option>
              {availableTopics.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="bank-results">
            <p role="status"><strong>{matchingCount} {matchingCount === 1 ? "article" : "articles"}</strong>{agreement ? ` in ${agreementName(agreement)}` : " across all agreements"}</p>
            <label className="excerpt-filter">
              <input type="checkbox" checked={excerptsOnly}
                onChange={(event) => setExcerptsOnly(event.target.checked)} />
              With treaty excerpts
            </label>
            <button type="button" className="clear-filters" disabled={!isFiltered} onClick={clearFilters}>Clear filters</button>
          </div>
        </div>
      </div>
      {matchingCount === 0 && <p className="empty-results">No articles match. Try a different search or clear the filters.</p>}
      {agreements.map((name) => {
        const articles = matchingArticles.filter((clause) => clause.agreement === name);
        if (!articles.length) return null;
        const chapters = [...new Set(articles.map((clause) => clause.chapter))];
        return (
          <section className="agreement-group" aria-label={agreementName(name)} key={name} data-agreement-colour={agreementStyles[name]?.colour}>
            <h3>{agreementName(name)} <small>{articles.length} {articles.length === 1 ? "article" : "articles"}</small></h3>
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
