"use client";

import { useEffect, useRef, useState } from "react";

export default function BriefingNote({
  text,
  onBack,
}: {
  text: string;
  onBack: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const preview = useRef<HTMLTextAreaElement>(null);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => { heading.current?.focus(); }, []);

  async function copyNote() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Briefing note copied.");
    } catch {
      preview.current?.focus();
      preview.current?.select();
      setCopyStatus("Text selected. Copy it using your device’s copy command.");
    }
  }

  return (
    <section className="workflow-panel position-draft" aria-labelledby="briefing-heading">
      <h2 id="briefing-heading" ref={heading} tabIndex={-1}>Review and copy</h2>
      <label className="wording-label" htmlFor="briefing-preview">Draft for review</label>
      <textarea id="briefing-preview" className="briefing-preview" ref={preview}
        rows={16} value={text} readOnly />
      <p className="proposal-note">Copy the draft before refreshing or closing this page.</p>
      <div className="position-actions briefing-actions">
        <button type="button" onClick={onBack}>Back to draft position</button>
        <button className="proposal-button" type="button" onClick={copyNote}>Copy briefing note</button>
      </div>
      <p role="status" className="assessment-status">{copyStatus}</p>
    </section>
  );
}
