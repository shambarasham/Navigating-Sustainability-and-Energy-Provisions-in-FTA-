"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { AssessmentSource } from "./assessment-workflow";

const topicOptions = [
  "Energy and electricity",
  "Climate change",
  "Biodiversity",
  "Forestry",
  "General provisions",
] as const;
type Topic = (typeof topicOptions)[number];

export default function ProposalForm({ onAssess }: { onAssess: (source: AssessmentSource) => void }) {
  const [wording, setWording] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [attempted, setAttempted] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const wordingInput = useRef<HTMLTextAreaElement>(null);
  const firstTopic = useRef<HTMLInputElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const restoreWordingFocus = useRef(false);
  const missingWording = attempted && !wording.trim();
  const missingTopics = attempted && topics.length === 0;

  useEffect(() => {
    if (reviewing) {
      reviewHeading.current?.focus();
    } else if (restoreWordingFocus.current) {
      wordingInput.current?.focus();
      restoreWordingFocus.current = false;
    }
  }, [reviewing]);

  function reviewProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (!wording.trim()) {
      wordingInput.current?.focus();
      return;
    }
    if (!topics.length) {
      firstTopic.current?.focus();
      return;
    }
    setAttempted(false);
    setReviewing(true);
  }

  return (
    <details className="clause proposal">
      <summary className="article">Paste a proposal</summary>
      <div className="clause-details">
        {reviewing ? (
          <section aria-labelledby="proposal-review-heading">
            <h2 id="proposal-review-heading" ref={reviewHeading} tabIndex={-1}>Illustrative proposal</h2>
            <ul className="tags" aria-label="Selected topics">
              {topicOptions.filter((topic) => topics.includes(topic)).map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
            <p className="proposal-wording">{wording}</p>
            <button className="proposal-button" type="button" onClick={() => {
              restoreWordingFocus.current = true;
              setReviewing(false);
            }}>Edit proposal</button>
            <button className="proposal-button assessment-start" type="button" onClick={() => onAssess({
              id: "illustrative-proposal",
              title: "Illustrative proposal",
              wording,
              wordingLabel: "Proposal wording",
              topics: topicOptions.filter((topic) => topics.includes(topic)),
            })}>Assess proposal</button>
          </section>
        ) : (
          <form onSubmit={reviewProposal} noValidate>
            <label className="wording-label" htmlFor="proposal-wording">Proposal wording</label>
            <textarea id="proposal-wording" ref={wordingInput} value={wording}
              onChange={(event) => setWording(event.target.value)}
              aria-invalid={missingWording}
              aria-describedby={missingWording ? "proposal-wording-error" : undefined}
              rows={7} required />
            {missingWording && <p className="proposal-error" id="proposal-wording-error" role="alert">
              Enter the proposal wording.
            </p>}
            <fieldset className="proposal-topics" aria-describedby={missingTopics ? "proposal-topic-error" : "proposal-topic-help"}>
              <legend>Topics</legend>
              <p id="proposal-topic-help">Select at least one topic. Use General provisions for matters such as definitions, scope or review.</p>
              {topicOptions.map((topic, index) => (
                <label key={topic}>
                  <input type="checkbox" ref={index === 0 ? firstTopic : undefined}
                    checked={topics.includes(topic)} aria-invalid={missingTopics}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setTopics((previous) => checked
                        ? [...previous, topic]
                        : previous.filter((item) => item !== topic));
                    }} />
                  {topic}
                </label>
              ))}
              {missingTopics && <p className="proposal-error" id="proposal-topic-error" role="alert">
                Select at least one topic.
              </p>}
            </fieldset>
            <button className="proposal-button" type="submit">Review proposal</button>
          </form>
        )}
        <p className="proposal-note">Your proposal stays on this page until you refresh or close it.</p>
      </div>
    </details>
  );
}
