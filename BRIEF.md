# Sustainability and Energy FTA Negotiating Toolkit

## Purpose

Help PETRA and other Malaysian government officers assess proposed sustainability provisions in free trade agreements and explain what Malaysia could seek to change, why and who should review it before any commitment is made.

## Scope

The first version assesses one clause at a time. It uses about five published FTA examples covering energy and electricity, climate change, biodiversity, forestry and circular economy. Officers can also paste an illustrative clause. Published reference PDFs cover relevant measures, laws and policies.

Accounts, shared records, agency notifications, approval workflows and automated ratings are outside the first version.

## What users can do

- As a PETRA officer, I can assess an energy or electricity clause and flag energy effects in cross-cutting provisions so MITI and other reviewers can see PETRA's reasoning and suggested safeguards.
- As an officer from the responsible ministry or agency, I can assess a sustainability clause within my mandate so my comments and proposed safeguards can inform Malaysia's draft position.
- As a MITI trade negotiation coordinator, I can use the copied draft summary to see the proposed response, proposed lead reviewer and other agencies whose input is needed.

## What done looks like

- Officers can filter examples by any of the five topics, open the official clause source, or paste and tag an illustrative clause.
- Officers can open a linked reference PDF and see the relevant section, article or page.
- The same form works for energy and other sustainability clauses. It covers existing commitments, policy space, ability to implement, energy security and economic impact. The officer chooses Green, Amber or Red and records a reason. Energy security can be marked Not applicable with a reason.
- Officers can record a proposed response, safeguards, a lead reviewer, other agencies to consult and open questions.
- Officers can copy a plain-text summary labelled **Draft for review** into a briefing note. It includes the clause, tags, source where available, assessment and reasons, proposed response, safeguards and reviewers.

## Technical approach

Use Next.js with TypeScript, GitHub for code and reference metadata, Vercel for hosting, and Vercel Blob for approved public reference PDFs, including files around 30 MB. Form entries stay in browser memory and clear when the page is refreshed or closed. See [architecture.md](./architecture.md).
