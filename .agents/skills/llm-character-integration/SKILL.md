---
name: llm-character-integration
description: Integrate or change Doctor Victor's configurable LLM service, authorized context, conversation memory, response validation, mock mode, or fallback; use for runtime AI behavior, not prompt experiments alone.
---

# LLM character integration

Read the [AI boundary](../../../docs/technical-architecture.md), [character decision](../../../docs/decisions.md), and [LLM agent scope](../../../.codex/agents/llm-engineer.toml). Use Doctor Victor in all new runtime identifiers and copy; never use the previous character identity.

## Inputs and output

Input: approved `AuthorizedCharacterContext` fields, prompt version, bounded dialogue history policy, provider settings, and fallback text. Output: provider-independent service behavior, a safe dialogue response, and mocked boundary tests.

## Workflow

1. Keep character configuration, discovered contextual knowledge, and provider adapter as separate inputs/modules.
2. Build context from an explicit allowlist; omit unrevealed answers, complete rule tables, credentials, and undiscovered facts.
3. Bound conversation history per approved policy. Send only the current player's text and authorized context to the provider.
4. Validate dialogue output; ignore extra action fields. On timeout, malformed output, or provider failure, return deterministic fallback text.
5. Ensure narrative reactions follow committed engine events, while hints receive only the engine-approved tier.

## Validation

Mock success, timeout, malformed output, and prompt-injection attempts. Assert chat cannot alter inventory, puzzles, doors, or endings and hidden facts never appear in provider input. No live API key is needed for mechanical tests. Do not invent Doctor Victor's personality or story.
