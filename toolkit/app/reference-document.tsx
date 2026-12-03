import type { ReactNode } from "react";

export type ReferenceDocument = {
  id: string;
  title: string;
  publisher: string;
  kind: string;
  officialUrl: string;
  blobUrl?: string;
};

export type ArticleReference = {
  referenceId: string;
  locator: string;
  pdfPage?: number;
};

export function ReferenceLink({
  document,
  locator,
  pdfPage,
  children,
}: {
  document: ReferenceDocument;
  locator?: string;
  pdfPage?: number;
  children?: ReactNode;
}) {
  const official = new URL(document.officialUrl);
  if (pdfPage) official.hash = `page=${pdfPage}`;

  return (
    <li>
      <a href={official.href} target="_blank" rel="noopener">{document.title}</a>
      <span className="reference-meta">{document.publisher} · {document.kind}</span>
      {locator && <span className="reference-meta">
        {locator}{pdfPage && <> · PDF page {pdfPage}</>}
      </span>}
      {document.blobUrl && <a href={document.blobUrl} target="_blank" rel="noopener">
        Open hosted PDF copy
      </a>}
      {children}
    </li>
  );
}
