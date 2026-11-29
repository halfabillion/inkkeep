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

## Challenges we ran into
- On-device inference is single-turn, with no tools or PDFs. Each action had to work as one self-contained prompt, including Risk review, which returns structured JSON.
- Silent fallback is the default failure of hybrid apps. We pulled the routing decision into one pure function (`decideRoute`) so Locked can be proven, in tests, never to reach the cloud.
- The model download needs a user gesture, so `initializeDeviceModel()` waits for the first click and shows progress instead of stalling.
- In the extension we wanted zero host permissions. The selection goes through `chrome.storage.session` and is read once, then cleared, rather than through a content script.

## Accomplishments that we're proud of
- A hybrid app where privacy routing is visible, testable and refusable, not a hidden implementation detail.
- A lamp that only reports what the SDK actually says (`inferenceSource`), never a guess.
- Accessible by default: keyboard path, labelled controls and WCAG AA contrast on every text style, including the lamp.
- 30 unit tests across routing, prompts, sensitivity, samples, the demo engine and the extension bridge.

## What we learned
Users trust an assistant more when it can say "no, that would leave your machine". Making refusal a first-class state (Locked) was more useful than making fallback smarter.

## What's next
Thin Android wrapper for on-device Nano on mobile; more locale-specific sensitivity patterns.

## Try it (for judges)
1. Open the hosted demo or run `npm install && npm run dev`.
2. Pick the "Bank complaint (sensitive)" sample: the sensitivity banner recommends Locked.
3. Choose Locked and click Rewrite: on a machine without Nano, InkKeep refuses and explains why, and nothing is sent.
4. Switch to Ask before cloud: the exact payload is shown, and nothing goes out until you click yes. The lamp then reads CLOUD.
5. In Chrome 139+ with Nano enabled, the same action shows ON DEVICE.

## Built with
Firebase AI Logic (hybrid web SDK, Gemini Nano + Gemini Developer API), Firebase App Check, TypeScript, Vite, Vitest, Chrome Extensions MV3 (side panel).

## Links (fill at submit time)
- Repo (Apache-2.0, `halfabillion` GitHub): https://github.com/halfabillion/inkkeep — currently **private** pending Ali's confirmation to make it public. Do not final-submit on Devpost until the repo is public and the YouTube URL exists.
- Hosted demo: TBD (optional)
- YouTube demo (public, ≤3 min): TBD — Ali uploads

## Open dependencies
- Real Firebase web config (free Spark project) → needed for a real ON DEVICE / CLOUD lamp in the video.
- Ali: YouTube upload.
