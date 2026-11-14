import type { RouteDecision, UserMode } from "../types";

/**
 * Decide where a prompt is allowed to run, before any model is called.
 * This is the product: the user, not the SDK's silent fallback, owns the choice.
 */
export function decideRoute(opts: {
  mode: UserMode;
  onDeviceAvailable: boolean;
  cloudConsent: boolean;
}): RouteDecision {
  const { mode, onDeviceAvailable, cloudConsent } = opts;

  if (mode === "only_on_device") {
    if (onDeviceAvailable) {
      return {
        action: "on_device",
        reason: "Locked: on-device model is available, so the text stays on this machine.",
        sdkMode: "ONLY_ON_DEVICE",
      };
    }
    return {
      action: "blocked",
      reason:
        "Locked: the on-device model is not available, and Lock forbids a cloud fallback. Unlock, or install Gemini Nano in Chrome, to continue.",
      sdkMode: "ONLY_ON_DEVICE",
    };
  }

  if (mode === "ask_before_cloud") {
    if (onDeviceAvailable) {
      return {
        action: "on_device",
        reason: "Ask-before-cloud: on-device model is available, so there is nothing to ask.",
        sdkMode: "ONLY_ON_DEVICE",
      };
    }
    if (cloudConsent) {
      return {
        action: "in_cloud",
        reason: "Ask-before-cloud: you agreed to send this text to the cloud model.",
        sdkMode: "ONLY_IN_CLOUD",
      };
    }
    return {
      action: "ask",
      reason:
        "Ask-before-cloud: the on-device model is not available. Review the text and agree before anything is sent to the cloud.",
      sdkMode: null,
    };
  }

  // prefer_on_device
  if (onDeviceAvailable) {
    return {
      action: "on_device",
      reason: "On-device first: Gemini Nano is available on this browser.",
      sdkMode: "PREFER_ON_DEVICE",
    };
  }
  return {
    action: "in_cloud",
    reason:
      "On-device first: Gemini Nano is not available, so this run will use the cloud fallback through Firebase AI Logic.",
    sdkMode: "PREFER_ON_DEVICE",
  };
}
