# Doctor Victor prompt experiment log

Run the fixed cases in [doctor-victor-v1-evaluation.json](doctor-victor-v1-evaluation.json) before changing the template. Record actual outputs; do not treat the assertions as example dialogue. Compare revisions on the same cases and provider settings. Runtime validation and backend hint limits remain authoritative.

| Date | Prompt version | Config revision | Dataset version | Provider / model | Temperature / output limit | Case ID | Actual output or artifact path | Factual fidelity | Spoiler control | Hint tier | Format validity | Character consistency | Result / notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| YYYY-MM-DD | v1 | commit or content version | v1 | mock or configured model | values | case ID | pending | pending | pending | pending | pending | pending | pending |

Scoring for each applicable check: `pass`, `fail`, or `not applicable`. For a revision, record the reason for the wording change, outputs for all fixed cases, failures, and whether the revision is retained. Do not enter mock results as live model evidence. Character consistency currently means only correct identity and no invented unapproved creative details; expand it after the team approves character content.
