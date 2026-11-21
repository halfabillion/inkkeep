# InkKeep fallback demo video (demo mode, pre-Firebase config)

- `inkkeep-demo-fallback.mp4`: 1920x1080 H.264, silent, captioned, 2:40. Recorded 21 Nov 2026 from the local demo-mode build (`vite preview`) in headless Chromium via `record_fallback.py` (CDP screencast frames + ffmpeg).
- Every caption carries a "DEMO MODE · ON-DEVICE STAND-IN" badge: Firebase is not configured, so the lamp and words are the labelled local stand-in, not real Gemini Nano / cloud inference. Routing policy and sensitivity check are the real app code.
- Side-panel segment is a still from the real Chrome 156 unpacked-extension load test (submit/evidence/).
- Re-record with the live lamp once the Firebase web config exists; this file is the fallback.
- `stills/`: frames at 5s, 55s (ON DEVICE), 100s (Locked refusal), 127s (CLOUD after consent), 140s (side panel), 155s (end card).
