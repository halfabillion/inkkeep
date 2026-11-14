import { buildPrompt } from "./prompts";
import { decideRoute } from "./routing";
import type {
  ActionId,
  Engine,
  GenerateRequest,
  GenerateResult,
} from "../types";

/**
 * Deterministic local stand-in so the UI and routing can be developed without
 * a Firebase project. Clearly labelled in the UI. Never used as a substitute
 * for Firebase AI Logic in a submitted build once config is present.
 */
function standInText(action: ActionId, text: string): string {
  const trimmed = text.trim();
  const first = trimmed.split(/\s+/).slice(0, 8).join(" ");
  switch (action) {
    case "rewrite":
      return `Rewritten draft (demo stand-in):\n\n${trimmed}\n\n— End of stand-in. Connect a Firebase project to run this through Firebase AI Logic.`;
    case "shorten": {
      const sentence = trimmed.split(/(?<=[.!?])\s+/)[0] ?? trimmed;
      return `${sentence}${sentence.endsWith(".") ? "" : "."} (Shortened in demo stand-in; facts beyond this first sentence were not kept.)`;
    }
    case "formalise":
      return `I am writing regarding the following matter.\n\n${trimmed}\n\nI would be grateful for your consideration. (Formalised in demo stand-in.)`;
    case "risk":
      return JSON.stringify(
        {
          summary:
            "Demo stand-in only: this is not a model review. Connect Firebase AI Logic for a real risk review.",
          flags: [
            {
              severity: "low",
              kind: "demo",
              excerpt: first || "(empty)",
              note: "Shown so the risk-review layout can be designed offline.",
            },
          ],
        },
        null,
        2,
      );
    case "summarise":
      return `Demo stand-in summary: the draft begins “${first}${trimmed.split(/\s+/).length > 8 ? "…" : ""}”. Connect Firebase AI Logic for a real summary.`;
  }
}

export function createStandInEngine(): Engine {
  return {
    kind: "stand-in",
    label: "Demo stand-in — Firebase is not configured. Routing still runs; the words are local placeholders.",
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

      const started = Date.now();
      // Tiny delay so the lamp has a moment to feel like a run.
      await new Promise((r) => setTimeout(r, 120));
      const source = decision.action === "in_cloud" ? "IN_CLOUD" : "ON_DEVICE";
      // The prompt is built even in demo mode, so a later swap to the real SDK
      // uses the same text. We do not send it anywhere here.
      void buildPrompt(req.action, req.text);
      return {
        ok: true,
        text: standInText(req.action, req.text),
        source,
        decision,
        durationMs: Date.now() - started,
        standIn: true,
      };
    },
  };
}
