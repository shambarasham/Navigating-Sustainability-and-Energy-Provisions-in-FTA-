# Architecture

## Sustainability and Energy FTA Negotiating Toolkit

This document describes the proposed architecture for the first working version. It supports PETRA officers assessing energy and electricity provisions, officers assessing sustainability provisions within their ministries' mandates, and MITI coordinators reviewing the resulting draft positions.

## System overview

| Component | Responsibility |
| --- | --- |
| GitHub | Version the Next.js source code, architecture and JSON files containing published clauses and reference metadata. |
| Vercel | Build and host the Next.js application. Use TypeScript for the application and its data types. |
| Browser | Filter and select clauses, hold one assessment in memory, apply validation and format the draft summary for copying. |
| Vercel Blob | Store approved public copies of reference PDFs for measures, laws and policies. The browser opens each file directly from its Blob URL. |

```mermaid
flowchart LR
    GitHub["GitHub"] -->|Build and deploy| Vercel["Next.js on Vercel"]
    Vercel -->|Interface and published data| Browser["Officer's browser"]
    Browser -->|Open reference PDF| Blob["Vercel Blob"]
    Browser -->|Copy draft summary| Note["Briefing note"]
```

## Clause selection and assessment

1. **Choose a clause.** Offer about five published FTA examples covering energy and electricity, climate change, biodiversity, forestry and circular economy. An example may carry multiple topic tags. Show the agreement, article number, original wording and official source link. Let the officer filter by topic or paste and tag an illustrative proposal.
2. **Assess the clause.** Use the same five checks throughout. For each applicable check, the officer selects a rating and enters a short reason. They can add references or evidence notes.
3. **Draft a position.** Capture the proposed response, suggested safeguards, proposed lead reviewer, other agencies to consult and any open questions. PETRA can flag energy implications in a cross-cutting clause. The proposed lead reviewer is an assessment field that MITI can use when coordinating input.
4. **Copy the summary.** Generate plain text headed **Draft for review** with the clause, topic tags and source where available, assessment results and reasons, proposed response, safeguards, reviewers and open questions. Include cited references and their locators when provided. Show a selectable preview so the officer can copy it manually if browser clipboard access fails.

### Assessment checks

| Check | What the officer considers |
| --- | --- |
| Existing commitments | Consistency with Malaysia's existing trade commitments |
| Policy space | Effects on Malaysia's ability to make or change domestic policy |
| Ability to implement | Current rules, resources and capacity |
| Energy security | Effects on energy supply, reliability or transition plans |
| Economic impact | Effects on competitiveness or affected sectors |

Display each rating as text alongside its colour. **Green** means no material concern was identified. **Amber** means more information, consultation or safeguards are needed. **Red** means a material concern requires review. **Not applicable** is available for Energy security only and requires a reason. Ratings are selected by the officer.

## Data and storage

| Record | Fields | Storage |
| --- | --- | --- |
| Published clause | Stable ID, agreement, article number, original wording, topic tags, official source URL and linked reference IDs | `data/clauses.json` in GitHub |
| Reference PDF | Stable ID, title, official source URL and Vercel Blob URL | `data/references.json` in GitHub, PDF in Vercel Blob |
| Clause-to-reference link | Reference ID and relevant section, article or page for that clause | Alongside the clause in `data/clauses.json` |
| In-progress assessment | Selected clause or pasted wording, tags, ratings and reasons, evidence notes, proposed response, safeguards, reviewers and open questions | Browser memory for the current page |

Validate the published JSON during the build. Require unique IDs, valid topic tags, working reference ID relationships and HTTPS source URLs. Verify the links and PDF locators when adding or replacing a reference. Render entered wording and notes as plain text. Assessment entries are kept in memory, so refreshing or closing the page clears them. Show that reminder beside the copy action. The application does not send assessment entries to Vercel or GitHub.

## Reference PDF publishing

1. A project maintainer uploads an approved public PDF through the Vercel dashboard to a public Blob store. Public Blob URLs can be opened by anyone with the link. Use versioned paths so a replacement does not silently change a previously cited document. [Vercel Blob documentation](https://vercel.com/docs/vercel-blob)
2. Add or update the reference JSON with the official source URL and Blob URL. Link it from relevant clauses with the section, article or page. Keep the official source visible alongside the hosted PDF.
3. Open both links in the deployed application and confirm the locator matches the stored edition. The expected files are around 30 MB and are opened on demand. The MVP needs no application upload route. If a later version adds uploads, files of this size require direct uploads to Blob because Vercel Functions limit request bodies to 4.5 MB. [Vercel upload limits](https://vercel.com/docs/vercel-blob/server-upload)

## Deployment and acceptance

Connect the GitHub repository to the Vercel project and use `main` for production deployment. The first version uses published treaty text, published reference PDFs and illustrative proposals. Accounts, shared records, agency notifications, approval workflows and automated ratings are outside this version.

- Filter the clause bank by each of the five topics. Select a published example, then paste and tag an illustrative proposal.
- Open an official clause source and a linked PDF, and confirm the displayed section, article or page.
- Complete the same assessment form for an energy clause and a sustainability clause. Confirm that every rating requires a reason and that Energy security can be marked Not applicable with a reason.
- Record a proposed response, safeguards, a proposed lead reviewer and other reviewing agencies. Copy the draft summary and check that it explains the proposed change, the reasoning and who should review it.
- Confirm that refreshing clears the in-progress assessment and that the copied summary is usable in a briefing note.

## Project brief

[Capstone MVP Brief, 30 November](./Capstone_MVP_Brief%2030%20Nov.docx)
