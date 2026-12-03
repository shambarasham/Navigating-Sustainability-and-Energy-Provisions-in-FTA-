"use client";

import { useEffect, useState } from "react";

export default function TreatyArticle({ article, sourceUrl }: { article: string; sourceUrl: string }) {
  const [wording, setWording] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    import("./treaty-wording").then(({ getTreatyWording }) =>
      getTreatyWording(sourceUrl, article),
    ).then((text) => {
      if (active) setWording(text);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [article, sourceUrl]);

  return (
    <section className="treaty-article" aria-label={`Treaty wording for Article ${article}`}>
      <h3>Treaty wording</h3>
      {wording ? (
        <div className="treaty-wording" role="region" aria-label="Official article text" tabIndex={0}>{wording}</div>
      ) : failed ? (
        <p role="status">The treaty text could not be loaded here. <a href={sourceUrl} target="_blank" rel="noopener">
          Read the official PDF (new tab)
        </a>.</p>
      ) : <p role="status">Loading the article from the official treaty PDF…</p>}
    </section>
  );
}
