# Ticket 001 · Open a published clause

**Status:** Draft for review  
**Design:** [System design](../../SYSTEM_DESIGN.md#6-build-sequence-and-pilot-acceptance)

## Outcome

As a PETRA officer, I can open the toolkit, select a published CPTPP clause and check its wording against the official treaty source.

This is the first small part of the clause-bank and references work in the system design. Establish the working page and data contract with one verified example, CPTPP Article 20.15(2), before adding more cases.

## Acceptance checks

| Case | Pass condition |
| --- | --- |
| Open the clause bank | The Next.js homepage loads on Vercel Preview. The CPTPP example is visible and keyboard-selectable on a laptop and a phone-sized screen. |
| Select the example | The page shows the agreement, article number, article title and the Energy and electricity and Climate change tags. Any excerpt is labelled. The official source opens at the relevant PDF page, and returning to the toolkit preserves the selection. |
| Reject incomplete data | An automated test supplies a clause without a source URL. Validation fails with the clause ID and missing field, and the build exits unsuccessfully. |

**Data touched:** A single published clause record in `toolkit/data/clauses.json`, read by the app. No user-entered assessment data in this ticket.

**Risk to check:** A wrong locator or ambiguous excerpt could mislead an officer. Compare the excerpt with the official PDF and verify the page link in Preview. The approved prototype has its own live URL and remains available during the MVP build. [Official treaty PDF, p. 13](https://www.dfat.gov.au/sites/default/files/20-environment.pdf#page=13)

**Later tickets:** Add the forestry example, topic filtering, domestic references and Blob PDF links, pasted proposals, assessment, drafting and copying.

## Review and completion

- Before coding, ask a second reviewer to check the ticket's scope and whether the three acceptance checks can be reproduced.
- On the implementation branch, automate one valid clause case and the missing-source failure case.
- Run the browser checks on the Vercel Preview URL and record the result with the pull request.
- Have a different model review the diff against this ticket. Resolve or document findings before merge.
- Open production after the release and confirm the example and its official source still load.
