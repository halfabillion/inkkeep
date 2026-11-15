# InkKeep — Devpost submission draft (#BuildHybridAI 2026) — NOT SUBMITTED

Deadline: Mon 30 Nov 2026, 22:00 UK. Internal: save Devpost draft 24–27 Nov, submit 28–29 Nov once the YouTube link exists.

**Name:** InkKeep
**Tagline:** A writing and review assistant that stays on your device unless you say otherwise.
**Platform:** Web / Chrome (Chrome Desktop 139+, plus a Chrome side-panel extension)

## Inspiration
Hybrid AI demos usually hide where inference happens. For drafts like bank complaints, job applications, medical or legal wording, *where* the model runs is the whole question. InkKeep turns that routing decision into the product.

## What it does
- Five single-turn actions: Rewrite, Shorten, Formalise, Risk review (structured JSON), Summarise.
- Three routing modes: **On-device first**, **Locked** (never leaves the machine; refuses if Gemini Nano is missing), **Ask before cloud** (shows the exact payload and waits for a yes).
- A lamp on every response reports the SDK's actual `inferenceSource` (ON DEVICE / CLOUD) or our policy state (LOCKED / WAITING FOR YOU), and a running activity log records each call.
- A local, non-model sensitivity check flags payment-card-like numbers, IBANs, UK National Insurance and sort-code-like patterns, and recommends Locked. That check never reaches any model.
- A Chrome side panel: select text on any page → right-click "Review in InkKeep (stays on device)". Permissions: `sidePanel`, `contextMenus`, `storage` only; no host permissions, no content scripts; the selection is held in session memory, read once, then cleared.

## How we built it (Firebase AI Logic)
- `firebase/ai` `getGenerativeModel` with hybrid `InferenceMode`: `PREFER_ON_DEVICE`, `ONLY_ON_DEVICE` (Locked) and `ONLY_IN_CLOUD` (after consent).
- `initializeDeviceModel()` is called after a user gesture, with download progress shown.
- `response.inferenceSource` drives the lamp and log.
- App Check (debug token on localhost, as the rules allow). TypeScript + Vite; unit tests for routing, prompts, sensitivity, samples, extension bridge.

## Challenges
On-device inference is single-turn with no tools or PDFs, so every action is designed as one self-contained prompt; and "fallback" had to be made explicit rather than silent.

## Accomplishments
A hybrid app where privacy routing is visible, testable and refusable — not a hidden implementation detail.

## What's next
Thin Android wrapper for on-device Nano on mobile; more locale-specific sensitivity patterns.

## Links (fill at submit time)
- Repo (public, Apache-2.0, `halfabillion` GitHub): TBD
- Hosted demo: TBD (optional)
- YouTube demo (public, ≤3 min): TBD — Ali uploads

## Open dependencies
- Real Firebase web config (free Spark project) → needed for a real ON DEVICE / CLOUD lamp in the video.
- Ali: YouTube upload.
