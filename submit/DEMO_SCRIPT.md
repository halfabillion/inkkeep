# InkKeep — 3-minute demo script (draft, 15 Nov 2026)

Target: ≤ 3:00, English, H.264. Must visibly show a real `ON DEVICE` lamp from `firebase/ai` (needs the real Firebase config + Chrome 139+ desktop that has downloaded Gemini Nano) and the Locked refusal path. Until the real config exists, record nothing final; demo-mode takes are rehearsal only (the lamp is labelled as a stand-in and must not be presented as real inference).

| Time | Screen | Voice-over / caption |
|---|---|---|
| 0:00–0:15 | InkKeep web app, empty draft state | "Some drafts should never leave your laptop. InkKeep is a writing and review assistant that makes the on-device vs cloud choice visible, and yours." |
| 0:15–0:35 | Point at the three modes: On-device first · Locked · Ask before cloud | "Every request goes through Firebase AI Logic hybrid inference. On-device first prefers Gemini Nano; Locked never leaves the machine; Ask-before-cloud shows exactly what would be sent." |
| 0:35–1:05 | Load sample **Client reply (ordinary)** → Rewrite (Ctrl+Enter) | Lamp shows **ON DEVICE** (real `inferenceSource`). Activity log row appears. "This lamp is the SDK's own answer, not our guess." |
| 1:05–1:35 | Load sample **Bank complaint (sensitive)** | Sensitivity banner recommends Locked (local, non-model check: card-like numbers, IBAN, NI pattern). Switch to Locked → Risk review (structured JSON) renders. "The check that spotted this never touched a model." |
| 1:35–2:05 | Locked with Nano unavailable (second profile / model not downloaded) | Locked refusal + guidance. "If Nano isn't here, Locked refuses. It never quietly falls back to cloud." |
| 2:05–2:30 | Ask before cloud → consent preview card → Yes | Lamp shows **CLOUD**. "Cloud only after you've seen the payload and said yes." |
| 2:30–2:50 | Chrome side panel: select text in a page → right-click **Review in InkKeep (stays on device)** | "Same app as a side panel. Three permissions, no host access; the selection lives in session memory and is cleared after one read." |
| 2:50–3:00 | Title card: InkKeep · repo URL · "Built with Firebase AI Logic" | "InkKeep. Private by default, capable when you allow it." |

Recording notes
- Show the Chrome flag `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` for 1–2 s only if time allows (judge-repro steps are in README).
- Keyboard path: Ctrl+Enter runs Rewrite; arrow keys move between modes — use it at least once on screen.
- No AI-authorship mention in voice-over or captions.
- Upload to YouTube is Ali's step (public link required by the rules).
