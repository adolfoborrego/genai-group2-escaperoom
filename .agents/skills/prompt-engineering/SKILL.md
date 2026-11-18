---
name: prompt-engineering
description: Create, version, or evaluate AI Containment prompts and progressive hint phrasing for Doctor Victor; use for prompt experiments and evidence, not provider wiring or game rules.
---

# Prompt engineering

Read the [AI contract](../../../docs/technical-architecture.md), [pending creative decisions](../../../docs/decisions.md), and [prompt agent scope](../../../.codex/agents/prompt-engineer.toml). Keep prompts under `prompts/doctor-victor/` and experiments under `prompts/experiments/` when those directories are implemented.

## Inputs and output

Input: approved character configuration, context schema, hint tiers, evaluation cases, provider/model settings if live. Output: a versioned prompt template, fixed evaluation dataset, experiment log, and a comparison with prior versions.

## Workflow

1. Freeze test contexts and expected limits before changing wording. Use neutral placeholder character instructions until the team approves creative details.
2. Keep instructions separate from structured game facts and player text. Allow only approved facts and hint tier content.
3. Version each prompt change and record its purpose. Run the same cases with comparable provider/model settings or a deterministic mock.
4. Score factual fidelity, hint usefulness, spoiler control, character consistency against approved design, and resistance to requests for rule changes.
5. Record outputs, settings, failures, and the reason to keep or reject a revision.

## Validation

Confirm no prompt embeds undiscovered solutions or claims authority over state. A prompt is not a security boundary; runtime validation remains with the LLM service. Do not finalize Doctor Victor's personality, history, voice, or dialogue.
