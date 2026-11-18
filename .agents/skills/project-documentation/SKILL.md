---
name: project-documentation
description: Write or update AI Containment setup, architecture, API, README, roadmap, test, or academic delivery documentation; use for durable project guidance and GenAI evidence records.
---

# Project documentation

Read [AGENTS.md](../../../AGENTS.md), the [architecture](../../../docs/technical-architecture.md), [decisions](../../../docs/decisions.md), and [roadmap](../../../docs/development-roadmap.md) as needed. The preserved GDD is [`docs/game-design.md`](../../../docs/game-design.md); inspect before proposing edits. Check the working tree before recreating or replacing README content.

## Inputs and output

Input: changed behavior or contract, actual setup/build/test commands, academic requirements, and evidence of GenAI use. Output: concise maintainable docs, updated decision or API notes, and reproducible evidence records where relevant.

## Workflow

1. Identify the authoritative document for the topic; edit it rather than creating a duplicate source of truth.
2. Verify names, paths, commands, environment variables, and examples against current files and code. Label planned commands or unapproved decisions clearly.
3. Explain what changed, why, affected modules, and how a student or reviewer can verify it.
4. For GenAI evidence, record prompt version, provider/model and settings, test context, output, assessment, iteration reason, and limitations without secrets or personal data.
5. Cross-link design and implementation docs; preserve useful historical work and record superseding decisions.

## Validation

Check links and paths, run documented commands when practical, and ensure the mock/offline path is understandable. Use Doctor Victor in new product documentation; do not fill in unapproved personality, story, visual, voice, or final dialogue details.
