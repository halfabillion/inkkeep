# InkKeep extension: real Chrome load test (15 Nov 2026, ~10:30 UK)

- Chrome 156.0.8078.47 (Official Build, 64-bit) on the box. Loaded unpacked from dist-extension/ (build 15 Nov 10:27 UK).
- Result: "Extension loaded", no Errors. Persisted after Chrome restart.
- Side panel opened: demo stand-in notice (Firebase not configured), three modes, Client reply sample.
- Rewrite (demo stand-in) produced output; lamp ON DEVICE (stand-in label); notes Firebase project needed for real inference.
- Right-click "Review in InkKeep (stays on device)" on https://example.com: routing log "Loaded 43 characters selected on https://example.com. Nothing was sent anywhere."; selection appeared in the draft.
- Screenshots: inkkeep-rewrite-result.webp, inkkeep-context-handoff.webp
- Not tested: real Gemini Nano / Firebase AI Logic (needs Ali's free Firebase web config).
