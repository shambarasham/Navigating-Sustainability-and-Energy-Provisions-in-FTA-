# Ticket 010 · Evidence-based clause assessment

An officer can generate an editable assessment for any article or excerpt in the clause bank. The draft shows a suggested disposition, the finding, the issue to verify and links to the cited Malaysian laws and policies.

## Reference documents

The assessment uses the Malaysian reference catalogue from [Ticket 003](https://github.com/shambarasham/Navigating-Sustainability-and-Energy-Provisions-in-FTA-/pull/7). That ticket catalogued 68 documents from the PETRA and NRES listings in [references.json](../../toolkit/data/references.json) and mapped relevant sources to published articles in [article-references.json](../../toolkit/data/article-references.json).

- `toolkit/data/assessment-passages.json` contains summaries of verified passages, each linked to a reference catalogue entry and a page or section.
- `toolkit/data/clause-assessments.json` records each provision’s finding, evidence gaps, and how each cited passage relates to the treaty wording.
- A source can directly support one element, partly support it, or provide context only. Direct support for an element does not by itself establish coverage of the whole provision. The assessment and briefing note show the section or PDF page, what the source establishes, and how it applies.
- The review explains what the provision calls for, the basis for the suggested outcome, and the negotiating next step. Checked dimensions cite their passages. **Evidence needed** applies when evidence is insufficient for a rating. **Needs review** flags a specific issue to resolve. **Redline** requires a documented conflict and a mapped citation. Any generated outcome remains editable by the officer.
- The assessment links directly to the catalogue. Existing article references from Ticket 003 appear under **Related documents for follow-up** when the draft cites no passage from that document. These documents carry into the briefing note for further checking.
- Drafts use the indexed passages packaged in the same release. Unsupported or incomplete findings default to **Needs review**. Use **Acceptable** only for scoped findings with cited support. Officers can choose **Redline** and explain the conflict in the proposed response.
- The briefing note includes the system’s original suggestion and sources alongside the officer’s edited assessment and disposition.

## Acceptance checks

1. Generate a draft for every published source identifier. Confirm the existing five checks are editable.
2. For CPTPP 20.15(2), verify the climate cooperation and energy management citations. For CPTPP 20.17(3)(a), verify the forest licensing citation and follow-up on territorial coverage and traceability.
3. For a source without a mapped passage, verify **Needs review**, the specific evidence gap and the absence of unrelated citations.
4. Change a suggested rating and disposition. Verify that the briefing note includes both the officer’s decisions and the system suggestion with its citations.
5. Generate CPTPP 20.15(2). Verify that the energy efficiency Act and climate policy appear as cited evidence and the Renewable Energy Act appears as a related Ticket 003 document for follow-up.

When adding a clause or excerpt, add its assessment entry and verify every cited passage against the official PDF. Run the data validation and production build together.
