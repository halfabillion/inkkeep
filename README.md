# InkKeep

A writing and review assistant that stays on your device unless you say otherwise.

InkKeep is an entry for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/). All generative inference goes through the [Firebase AI Logic](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) hybrid SDK: Gemini Nano 4 on Chrome Desktop when it is available, and a cloud Gemini model only when the user allows it.

## Why it exists

On-device models are private and free to run. Cloud models are more capable and available on every machine. Most “hybrid” demos hide that choice. InkKeep makes the choice the product:

- **On-device first** — use Nano when it is there; fall back to cloud if it is not.
- **Locked** — never leave the machine. If Nano is missing, InkKeep refuses rather than quietly calling the cloud.
- **Ask before cloud** — show what would be sent, and wait for a yes.

A lamp on every response reports the actual `inferenceSource` from the SDK (`ON_DEVICE` or `IN_CLOUD`), or `LOCKED` / `WAITING` from our policy.

A local, non-model check recommends Locked when it sees payment-card-like numbers, IBANs, UK National Insurance patterns, or similar sensitive markers. That check never goes to a model.

## Actions

Each action is a **single-turn** prompt. On-device inference does not support multi-turn chat, tools, or PDFs.

- Rewrite
- Shorten
- Formalise
- Risk review (structured JSON)
- Summarise

## Run locally (demo mode)

Demo mode needs no Firebase project. Responses are a deterministic local stand-in so the UI, routing and sensitivity policy can be developed and tested offline. The lamp is labelled as a stand-in.

```bash
npm install
npm test
npm run dev
```

Open the printed localhost URL. Toggle “Pretend Nano is available” to walk the on-device and fallback paths.

## Run with real Firebase AI Logic

1. Create a free Firebase project (Spark). Enable Firebase AI Logic (Gemini Developer API) and App Check.
2. Copy `.env.example` to `.env` and fill in the **public** web config only.
3. For localhost, leave `VITE_FIREBASE_APPCHECK_DEBUG=true`, start the app, and safelist the printed debug token in the Firebase console. Hackathon rules accept debug tokens in submissions.
4. Use **Chrome on Desktop, version 139 or higher**. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome. The first on-device call may download the model (several minutes). `initializeDeviceModel()` runs after you click an action, as the SDK requires a user gesture.
5. `npm run dev` or `npm run build && npm run preview`.

If the config is missing, the app stays in demo mode. It will not call any other model API.

## Chrome side panel (extension build)

```bash
npm run build:extension
```

Then open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist-extension/`. Click the InkKeep toolbar icon to open the side panel, or select text on any page and right-click **Review in InkKeep (stays on device)**.

The extension asks for three permissions only: `sidePanel`, `contextMenus` and `storage`. It has no host permissions and no content scripts. A selection is held in `chrome.storage.session` (memory only), read once by the panel and then cleared; the activity log records the page origin, never the full URL.

## How routing is decided

Routing lives in one pure function, `decideRoute()` in `src/lib/routing.ts`, so it can be unit-tested without a browser:

| Mode | Nano available | Nano missing |
|---|---|---|
| On-device first | `PREFER_ON_DEVICE` → on device | falls back to cloud (lamp says CLOUD) |
| Locked | `ONLY_ON_DEVICE` → on device | refuses, with guidance; no network call |
| Ask before cloud | on device | shows the exact payload; `ONLY_IN_CLOUD` only after an explicit yes |

The cloud model is `gemini-3.5-flash-lite` through the Gemini Developer API backend. The lamp never guesses: it shows the SDK's `inferenceSource` for real calls, and a labelled stand-in in demo mode.

## Project layout

```
src/main.ts                 UI wiring, lamp, activity log
src/lib/routing.ts          mode + availability + consent → decision
src/lib/firebase-engine.ts  Firebase AI Logic hybrid model (getAI / getGenerativeModel / App Check)
src/lib/standin.ts          deterministic demo-mode engine (no network)
src/lib/prompts.ts          single-turn prompts for the five actions
src/lib/sensitivity.ts      local regex-only sensitivity check
src/lib/extension-bridge.ts side-panel selection hand-off (chrome.storage.session)
extension/                  MV3 manifest + service worker
tests/                      vitest suites (routing, prompts, sensitivity, samples, stand-in, extension)
```

## Tests

```bash
npm test          # 30 tests across 6 files
npm run build     # type-check + web build
npm run build:extension
```

## Privacy notes

- No analytics, no telemetry, no third-party scripts.
- The sensitivity check is plain pattern matching in the page; its result is never sent anywhere.
- In Ask-before-cloud mode, the preview shows exactly the prompt text that would be sent.
- The activity log stays in the page and is cleared on reload.

## Licence

Apache License 2.0. Copyright 2026 Ali Ghaedi. See [LICENSE](./LICENSE).
