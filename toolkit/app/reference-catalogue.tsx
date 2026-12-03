"use client";

import { useState } from "react";
import { ReferenceLink } from "./reference-document";
import type { ReferenceDocument } from "./reference-document";

export default function ReferenceCatalogue({ documents }: { documents: ReferenceDocument[] }) {
  const [query, setQuery] = useState("");
  const [publisher, setPublisher] = useState("");
  const publishers = [...new Set(documents.map((document) => document.publisher))];
  const search = query.trim().toLowerCase();
  const results = documents.filter((document) =>
    (!publisher || document.publisher === publisher) &&
    `${document.title} ${document.kind}`.toLowerCase().includes(search),
  );

  return (
    <section className="reference-catalogue" id="reference-documents" aria-labelledby="reference-heading">
      <h2 id="reference-heading">Malaysian reference documents</h2>
      <p className="intro">
        Browse the <a href="https://www.petra.gov.my/v2/documents/akta-sektor-tenaga">PETRA energy-sector listing</a>
        {" and the "}
        <a href="https://www.nres.gov.my/ms-my/PustakaMedia/Pages/PenerbitanKementerian.aspx">NRES publications listing</a>.
      </p>
      <div className="clause-filter">
        <label htmlFor="reference-search">Find a document</label>
        <input id="reference-search" type="search" value={query}
          onChange={(event) => setQuery(event.target.value)} />
        <label htmlFor="reference-publisher">Listed by</label>
        <select id="reference-publisher" value={publisher}
          onChange={(event) => setPublisher(event.target.value)}>
          <option value="">All publishers</option>
          {publishers.map((item) => <option key={item}>{item}</option>)}
        </select>
        <p role="status">{results.length} {results.length === 1 ? "document" : "documents"}</p>
      </div>
      {results.length ? (
        <ul className="reference-list">
          {results.map((document) => <ReferenceLink key={document.id} document={document} />)}
        </ul>
      ) : <p>No documents match these filters.</p>}
    </section>
  );
}
