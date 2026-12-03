# System design

**Sustainability and Energy FTA Negotiating Toolkit · Approved MVP design**

This design turns the approved four-screen prototype into a build plan. It uses the [capstone brief](https://github.com/shambarasham/Navigating-Sustainability-and-Energy-Provisions-in-FTA-/blob/docs/mvp-brief/BRIEF.md), [architecture](./architecture.md) and [live mock-up](https://ftatoolkit1.vercel.app/) as its baseline.

## Design decision

**Approach B is the MVP baseline.** Build a static Next.js and TypeScript application with the approved four-screen flow, one active browser-only assessment, curated clause and reference data in GitHub, and approved public PDFs in Vercel Blob. Deploy the MVP to a separate Vercel project.

| Deferred approach | When to revisit |
| --- | --- |
| **A. Extend the HTML mock-up** | Revisit if a separate demonstration needs additional examples or a different presentation flow. |
| **C. Add accounts and shared drafts** | Revisit if the pilot establishes a need for saved assessments or in-tool ministry hand-offs. Confirm permissions, record ownership and retention before designing that version. |

## 1. Users and scope

The toolkit helps officers assess one FTA clause and prepare a draft position before Malaysia makes a commitment.

| User | Responsibility in the workflow |
| --- | --- |
| PETRA officer | Assess energy and electricity provisions and flag energy effects in cross-cutting clauses. |
| NRES or another responsible ministry or agency | Assess provisions within its mandate and propose safeguards. For forestry, consult relevant federal and state forestry authorities according to the issue. |
| MITI trade negotiation coordinator | Use the copied draft to coordinate input and identify who should lead or review the position. |

The MVP uses one shared workflow. Reviewer names are draft recommendations. Accounts, role-based access, shared records, agency notifications, approvals, automated ratings and PDF extraction are outside the MVP.

## 2. System boundaries

| Layer | Proposed design |
| --- | --- |
| Application | Next.js App Router and TypeScript. One route, `/`, with four steps. Use static export and a client component for the assessment flow. |
| Source control | GitHub stores the app, schema, tests, clause JSON and reference metadata. Put the MVP in `toolkit/` so the existing `mockup/` remains available as a design reference. |
| Build | Validate the curated JSON before building. Package the validated data with the static application. Route handlers, server actions, APIs and databases are outside this design. |
| Browser | Holds the selected clause, ratings and draft position in memory. Step changes and back navigation preserve entries. Refreshing or closing the page clears them. |
| Hosting | Use a separate Vercel project rooted at `toolkit/`. Build with Next.js and verify that the preview serves the generated `out/` output at `/`. The root-level Vercel configuration currently serves the prototype, so verify the MVP project uses its own root before its first deployment. |
| Reference storage | Use Vercel Blob for approved public PDF copies. Open files only when requested. Keep the official source link, edition and locator with each reference. |

[Next.js static export](https://nextjs.org/docs/app/guides/static-exports) · [Vercel project roots](https://vercel.com/docs/monorepos) · [Vercel Blob public storage](https://vercel.com/docs/vercel-blob/public-storage)

```mermaid
flowchart LR
    Repo["GitHub · code and curated data"] -->|"Validate and build"| Host["Vercel · static app"]
    Host -->|"Serve toolkit"| Browser["Officer's browser"]
    Browser -->|"Open reference"| PDF["Vercel Blob PDF"]
    Browser -->|"Copy draft"| Note["Briefing note"]
```

## 3. Screen behaviour

| Step | Interaction and checks |
| --- | --- |
| **1. Choose a clause** | Filter the published bank by topic. Display agreement, article, published wording or a clearly labelled excerpt, topic tags and official source. Show relevant domestic references and their locators. An illustrative proposal requires non-blank wording and at least one topic. |
| **2. Assess the clause** | Use five checks in the same order for every topic. Require an officer-selected rating and a reason for each check. Clearly label any preset ratings as illustrative. Allow optional evidence notes and links to curated references. |
| **3. Draft a position** | Require a disposition, proposed response and proposed lead reviewer. Allow safeguards, other reviewing agencies and open questions. The officer selects the disposition independently of the check ratings. |
| **4. Review and copy** | Generate a plain-text **Draft for review** with the clause, source where available, tags, ratings and reasons, evidence, proposed response, safeguards and reviewers. Provide a selectable preview and a manual-copy fallback. Remind the user to copy before refreshing or closing the page. |

The five checks are **Existing commitments**, **Policy space**, **Ability to implement**, **Energy security** and **Economic impact**. Use **Green** for no material concern, **Amber** for further information, consultation or safeguards, and **Red** for a material concern requiring review. **Not applicable** is available for Energy security and requires a reason. Show rating names with their colours and move keyboard focus to the first field needing attention.

Keep one active assessment in the MVP. When an officer changes the source clause after entering edits, ask before starting a fresh assessment. Treat revised clause wording as a new assessment so the copied draft always matches the wording reviewed.

## 4. Data design

All paths below are relative to `toolkit/`.

| Record | Key fields and relationships | Storage |
| --- | --- | --- |
| Published clause | Unique ID, agreement, chapter or article locator, title, wording, wording kind (full text or excerpt), topic tags, official source URL, linked references | `data/clauses.json` |
| Reference document | Unique ID, title, publisher, edition or date, official source URL, Blob URL when the approved copy is available | `data/references.json` |
| Clause-to-reference link | Reference ID and at least one locator such as section, article, exhibit or page. A clause can link to several documents. | Within each clause |
| Assessment | Published clause ID or pasted wording and tags, five check results and reasons, cited reference IDs and notes, proposed disposition, response, safeguards, reviewers and open questions | Browser memory only |

The five topic tags for pasted proposals are Energy and electricity, Climate change, Biodiversity, Forestry, and General provisions. Use General provisions for matters such as definitions, scope, implementation, consultations and review. The published clause bank also uses tags for additional topics covered by the treaty chapters. At build time, check unique IDs, recognised tags, required metadata and HTTPS links. Reject missing reference IDs and incomplete locators. At publication review, open official and Blob links and compare the edition and locator. If a Blob copy is pending, show the official link and record the missing copy as a pilot acceptance item.

Start with the verified prototype examples, **CPTPP Article 20.15(2)** for low-emissions cooperation and **Article 20.17(3)(a)** for illegal logging and legal timber trade. Add enough verified examples to reach about five and cover all five topics before pilot acceptance.

## 5. Content publishing and draft handling

1. A maintainer verifies the title, edition, source and relevant passages of each published measure, law or policy.
2. Upload an approved public PDF, including files around 30 MB, directly through the Vercel Blob dashboard. Use distinct paths for new editions and retain the source link. The toolkit contains no upload form or Blob write token.
3. Add or update the JSON and check the clause, source and PDF on Vercel Preview. Open the PDF from the evidence panel on demand.
4. Keep pasted text and draft notes in browser memory. Render them as plain text and exclude draft content from network requests, logs and analytics. Use published and illustrative material in the pilot.

## 6. Build sequence and pilot acceptance

| Ticket | Observable outcome |
| --- | --- |
| **1. Clause bank and references** | The two verified cases load from validated JSON. Topic filtering, source links, evidence locators and the pasted-proposal path work. Add the remaining examples and approved PDF copies before the pilot. |
| **2. Assessment form** | The energy and forestry cases use the same five checks. Missing reasons block progress, and Energy security can be marked Not applicable with a reason. |
| **3. Draft and copy** | The officer enters a response and reviewers, sees a draft matching the assessed clause and can copy it. Back navigation preserves the draft and refresh clears it. |
| **4. Preview and pilot** | On Vercel Preview, test the homepage, energy case, forestry case and pasted proposal. Check official and Blob PDF links against their locators. Walk through a test case with a PETRA officer and a reviewer for another mandate. |

Start with [Ticket 001 — Open a published clause](./docs/tickets/001-open-a-published-clause.md). It establishes the homepage and data contract with one verified example. Add the forestry example and reference workflow in follow-on tickets.

For each ticket, have a second reviewer check the scope and acceptance criteria before coding. Work on a branch, automate a working case and a failure case, and record the browser walkthrough on Vercel Preview. Have a different model review the diff and resolve or document its findings before merging. After production deployment, run a short smoke test. Before pilot acceptance, confirm all five topics are covered, clipboard fallback works, and the summary is usable in a briefing note.

**Items to confirm before pilot acceptance**

- Confirm the three or so additional published clauses and who signs off on their source wording and references.
- Confirm which approved public PDF editions have been uploaded to Vercel Blob and record their actual URLs.
- Confirm the proposed MVP reviewer and maintainer responsibilities before the pilot.
