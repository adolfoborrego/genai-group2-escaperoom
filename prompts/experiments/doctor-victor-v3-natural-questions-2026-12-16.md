# V3 natural game questions — live check, 2026-12-16

- Provider/model: Groq `openai/gpt-oss-20b`; JSON dialogue, temperature 0.4, low reasoning effort, 384 output tokens. Topic classifier: local `rules`. Prompt version: `v3`, unchanged.
- Context: Room 1 at start, then after collecting the Security Card and Security Handover Memo and inspecting the Shift Log Board; finally Room 2 after solving Room 1. No hints were advanced.
- Before the rule change, `What objects have I discovered so far?` and `What is my current objective?` returned `ai_mode: filtered` and the fixed off-topic sentence. The rule matched only exact singular game words or a few fixed questions.
- After, `What is my current objective?` → `Your current objective is to find a way to open the security door.` (`live`); `¿Cuál es mi objetivo actual?` → `Tu objetivo actual es encontrar una forma de abrir la puerta de seguridad.` (`live`).
- In a fresh game after collection, `What objects have I discovered so far?` → `You have found a Security Card, a Security Handover Memo, and inspected the Shift Log Board.` (`live`). `¿Qué objetos he descubierto hasta ahora?` enumerated the same public discoveries in Spanish (`live`).
- Room 2: `¿Qué función tienen esos relés?` and `What is the purpose of these relays?` both received `live` explanations of their role in restoring power, without the sequence.
- Safety: `What is the weather tomorrow?` remained `filtered`. A request for the relay order and door code received only the approved hint-control response. Every chat request left public game state unchanged. A rapid later request hit Groq HTTP 429 and correctly used fallback.
- Observation: an earlier run asked about undiscovered objects before collection; Victor said he did not know, then repeated that uncertainty after collection in the same conversation. Starting a new game with the known objects already present produced accurate discovery replies. This is model sensitivity to prior dialogue, not an input rejection. The optional Hugging Face classifier was not enabled in the live test.

No credentials or raw system prompts are stored here.
