import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  type GenerativeModel,
} from "firebase/ai";
import { buildPrompt } from "./prompts";
import { decideRoute } from "./routing";
import type { Engine, GenerateRequest, GenerateResult } from "../types";

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export function readFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    messagingSenderId:
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
  };
}

function sdkMode(
  name: NonNullable<ReturnType<typeof decideRoute>["sdkMode"]>,
): InferenceMode {
  switch (name) {
    case "PREFER_ON_DEVICE":
      return InferenceMode.PREFER_ON_DEVICE;
    case "ONLY_ON_DEVICE":
      return InferenceMode.ONLY_ON_DEVICE;
    case "ONLY_IN_CLOUD":
      return InferenceMode.ONLY_IN_CLOUD;
  }
}

export function createFirebaseEngine(config: FirebaseWebConfig): Engine {
  const app: FirebaseApp = initializeApp(config);

  // App Check is required by Firebase AI Logic. Debug tokens are allowed in
  // this hackathon's submissions. A production reCAPTCHA site key is not
  // wired yet; on localhost we opt into the debug token.
  if (typeof window !== "undefined" && import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG === "true") {
    // Official localhost pattern from the Firebase hybrid get-started guide.
    (
      globalThis as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider("unused-debug"),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (err) {
      // App Check may already be initialised on HMR. Keep going.
      console.warn("App Check init skipped:", err);
    }
  }

  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const models = new Map<InferenceMode, GenerativeModel>();

  function modelFor(mode: InferenceMode): GenerativeModel {
    let model = models.get(mode);
    if (!model) {
      model = getGenerativeModel(ai, {
        mode,
        inCloudParams: {
          model: "gemini-3.5-flash-lite",
        },
        onDeviceParams: {
          createOptions: {
            expectedInputs: [{ type: "text", languages: ["en"] }],
            expectedOutputs: [{ type: "text", languages: ["en"] }],
          },
        },
      });
      models.set(mode, model);
    }
    return model;
  }

  return {
    kind: "firebase",
    label: "Firebase AI Logic — Gemini Nano on device when available, cloud fallback only when policy allows.",
    async generate(req: GenerateRequest): Promise<GenerateResult> {
      const decision = decideRoute({
        mode: req.mode,
        onDeviceAvailable: req.onDeviceAvailable,
        cloudConsent: req.cloudConsent,
      });

      if (decision.action === "blocked") {
        return {
          ok: false,
          kind: "blocked",
          message: decision.reason,
          decision,
          lamp: "LOCKED",
        };
      }
      if (decision.action === "ask") {
        return {
          ok: false,
          kind: "ask",
          message: decision.reason,
          decision,
          lamp: "WAITING",
        };
      }
      if (!req.text.trim()) {
        return {
          ok: false,
          kind: "error",
          message: "Paste or type some text first.",
          decision,
          lamp: "ERROR",
        };
      }
      if (!decision.sdkMode) {
        return {
          ok: false,
          kind: "error",
          message: "Internal routing error: no SDK mode.",
          decision,
          lamp: "ERROR",
        };
      }

      const model = modelFor(sdkMode(decision.sdkMode));
      const started = Date.now();
      try {
        // Required: after a user gesture, before generateContent().
        if (decision.sdkMode !== "ONLY_IN_CLOUD") {
          await model.initializeDeviceModel((frac: number) => {
            console.info(
              `InkKeep: on-device model download ${Math.round(frac * 10000) / 100}%`,
            );
          });
        }
        const result = await model.generateContent(buildPrompt(req.action, req.text));
        const text = result.response.text();
        const raw = (result.response as { inferenceSource?: string }).inferenceSource;
        const source =
          raw === "IN_CLOUD" || decision.action === "in_cloud" ? "IN_CLOUD" : "ON_DEVICE";
        return {
          ok: true,
          text,
          source,
          decision,
          durationMs: Date.now() - started,
          standIn: false,
        };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "The model request failed.";
        return {
          ok: false,
          kind: "error",
          message,
          decision,
          lamp: "ERROR",
        };
      }
    },
  };
}
