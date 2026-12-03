# Ticket 010 · Evidence-based clause assessment

An officer can generate an editable assessment for any article or excerpt in the clause bank. The draft shows a suggested disposition, the finding, the issue to verify and links to the cited Malaysian laws and policies.

- `toolkit/data/assessment-passages.json` contains summaries of verified passages, each linked to a reference catalogue entry and a page or section.
- `toolkit/data/clause-assessments.json` links each published article or excerpt to applicable passages and records a clause-specific finding and follow-up.
- Drafts use the indexed passages packaged in the same release. Unsupported or incomplete findings default to **Needs review**. Use **Acceptable** only for scoped findings with cited support. Officers can choose **Redline** and explain the conflict in the proposed response.
- The briefing note includes the system’s original suggestion and sources alongside the officer’s edited assessment and disposition.

## Acceptance checks

1. Generate a draft for every published source identifier. Confirm the existing five checks are editable.
2. For CPTPP 20.15(2), verify the climate cooperation and energy management citations. For CPTPP 20.17(3)(a), verify the forest licensing citation and follow-up on territorial coverage and traceability.
3. For a source without a mapped passage, verify **Needs review**, the specific evidence gap and the absence of unrelated citations.
4. Change a suggested rating and disposition. Verify that the briefing note includes both the officer’s decisions and the system suggestion with its citations.

When adding a clause or excerpt, add its assessment entry and verify every cited passage against the official PDF. Run the data validation and production build together.
