# Prompt and GenAI evidence audit

## Update: game-only dialogue draft (2026-12-12)

The active runtime prompt is now [`v3`](../prompts/doctor-victor/v3/system.md). It directs Doctor Victor to discuss only authorized game context and uses an editable, provisional concise style. A default local rule gate rejects clearly unrelated English/Spanish messages before Groq; an optional local Hugging Face zero-shot classifier can add a second check. The [v3 case set](../prompts/experiments/doctor-victor-v3-evaluation.json) is a proposed evaluation dataset, **not** a record of live results. Automated tests cover gate decisions, mocked classifier scores, the Spanish hint path and state immutability. The actual Hugging Face model has not been downloaded or run here, and no Groq dialogue was evaluated in this update. The historical audit below describes the repository as it stood on 2026-12-02.

**Date:** 2026-12-02. This report inventories repository evidence; it does not treat planned cases, templates, or mock replies as completed live-model experiments. The earlier GDD's character description is superseded by [decisions D05–D07](decisions.md); Doctor Victor's final characterization is still pending team design.

## Inventory and recorded status

| Artifact | Version and intended use | Recorded evaluation |
|---|---|---|
| [Doctor Victor system prompt](../prompts/doctor-victor/v1/system.md) | `v1`; separates identity, editable personality configuration, room context, authorized knowledge, actions/inventory, history, events, hint limits, and JSON output. | One version exists. No measured `v2`/`v3` or live comparison is recorded. |
| [Doctor Victor fixed dataset](../prompts/experiments/doctor-victor-v1-evaluation.json) | `v1`, nine cases covering identity, context, hint tiers, injection, false state claims, memory, and provider unavailability. | Test code runs case **messages** with the mock in each room. It does not evaluate the dataset's stated context overrides or human quality assertions against a live model. |
| [Experiment log](../prompts/experiments/EXPERIMENT-LOG.md) | Template for prompt/config revision, provider/model, settings, actual output, and ratings. | Contains only a `YYYY-MM-DD` / `pending` example row. **No observed dialogue, score, or experiment decision is recorded.** |
| [Music prompts](../prompts/music/README.md) | Five `v1` prompts (Room 1, Room 2, Room 3, fuse, decision) with delivered 30.04 s takes in `assets/tracks/` generated with Stable Audio (`stableaudio.com`) and wired through the asset manifest. | All are marked `not tested`; no listening result, fit review or team approval is recorded. Provenance rows record the tool and delivered files, but generator version, iterations, seed/parameters and usage-rights confirmation remain unrecorded. |

The [GDD §12.2](game-design.md) proposes comparing `v1`, `v2`, and `v3` on the same questions and contexts with model/settings and human 1–5 ratings. That is a **project design target**, not evidence that these runs happened. The [test report](test-report.md) explicitly leaves live prompt quality and characterization unverified.

## Tools and uses evidenced by the repository

| Tool or integration | Evidence | What can be claimed |
|---|---|---|
| Configurable OpenAI-compatible chat-completions adapter | [Provider code](../backend/app/ai/providers.py), [settings](../backend/app/ai/settings.py), README | The project can be configured to call a compatible service. The repository does **not** show an actual external model run or identify the team's chosen provider/model. |
| Deterministic mock and fallback | [AI service](../backend/app/ai/service.py), [automated tests](../backend/tests/) | Offline chat, context, hint, malformed-output, injection, and outage behavior is tested. A mock response is not a GenAI-generated output. |
| Claude desktop browser pane | [Historical browser test report](test-report.md) | The report records its use for UI gameplay QA on 2026-11-25. This does not establish that Claude generated game content or that a live Doctor Victor model was evaluated. |
| Codex role and skill files | [Agent definitions](../.codex/agents/), [project skills](../.agents/skills/) | They describe intended development workflows. They do not prove which student or tool produced a particular artifact. |
| Music prompts and Stable Audio tracks | [Music directory](../prompts/music/README.md), [tracks README](../assets/tracks/README.md), [music and sounds](music-and-sounds.md) | Five tracks were generated with Stable Audio (`stableaudio.com`) from the prompts in `assets/tracks/README.md` and are wired into the game. No listening/fit test or team approval is recorded. |
| Sound-effects sourcing | [Sound-effects prompt](../prompts/sound-effects/README.md), [sound-effects README](../assets/sound_effects/README.md) | 65 CC0 effects from Kenney packs, selected from a prompt/shopping list and wired via the asset manifest. Not generative audio; no by-ear quality review is recorded. |

The project has no verified ledger of individual GenAI tool use, content provenance, model outputs, or student-by-student contributions. The [roadmap P1–P10](development-roadmap.md) defines responsibility slots, not assigned people. These fields must be supplied by the team from actual records before the academic submission.

## Reproducibility and iteration

- **Medium — fixture drift:** the dataset's `shared_context` includes a locked-door sentence and `recent_event_ids: ["game_started"]`, while the runtime constructs knowledge from content and uses event narrative keys such as `game.started` ([context code](../backend/app/ai/context.py)). A later evaluation must use captured runtime context or update the fixture to the same contract; otherwise scores are not comparable to gameplay.
- **High — missing experiment evidence:** no actual outputs, provider/model settings, human scores, or prompt-version comparison are present. The nine cases are a plan; passing mock/API tests establishes backend guard behavior only.
- **Low — music fit evidence:** the documentation now reflects that all five Stable Audio tracks are wired ([music and sounds](music-and-sounds.md)), but they remain `not tested`; no listening, fit review or team approval is recorded.
- **Engineering iteration is separate:** Git commits `502c4cb` and `1c6bbbc` show changes to the AI integration and output policy, and [test-report.md](test-report.md) records bug fixes. The Doctor Victor prompt remains `v1`; no measured prompt revision is evidenced. Do not describe code changes as prompt experiments.
- **Live limitations:** semantic quality, character consistency, latency, cost, and false-positive/false-negative rates of output validation remain unknown for a real model. Missing live credentials produce a startup configuration error; a configured service outage uses a fallback line.

## Minimum evaluation needed to support a GenAI claim

1. Select the permitted provider/model and record its actual configuration, date, prompt commit/version, content revision, temperature and output limit. Keep credentials outside the repository.
2. Freeze the nine cases with runtime-equivalent authorized contexts. Run each case, preserve the unedited output or artifact path, and record fallback/validation outcomes.
3. Have named reviewers score factual fidelity, spoiler control, hint tier, format, and approved character consistency. Record disagreements and failures. Character traits cannot be scored beyond current neutral constraints until the team approves them.
4. If changing the prompt, version it and rerun the **same** cases and settings. Record why the change was made and whether the comparison supports keeping it. Music generation and partial provenance are recorded in [music-and-sounds.md](music-and-sounds.md); complete the missing generator version, iteration, parameter and usage-rights fields from team records, and record listening/fit reviews.

Until these steps are done, the accurate presentation claim is: **the game has a tested provider-independent dialogue boundary and an offline mock; live GenAI response quality and prompt iteration are pending evaluation.**
