import { describe, expect, it } from "vitest";
import { decideRoute } from "../src/lib/routing";

describe("decideRoute", () => {
  it("prefers on-device when Nano is available", () => {
    const d = decideRoute({
      mode: "prefer_on_device",
      onDeviceAvailable: true,
      cloudConsent: false,
    });
    expect(d.action).toBe("on_device");
    expect(d.sdkMode).toBe("PREFER_ON_DEVICE");
  });

  it("falls back to cloud when Nano is missing in prefer mode, without asking", () => {
    const d = decideRoute({
      mode: "prefer_on_device",
      onDeviceAvailable: false,
      cloudConsent: false,
    });
    expect(d.action).toBe("in_cloud");
    expect(d.sdkMode).toBe("PREFER_ON_DEVICE");
  });

  it("locks and runs on-device when Nano is available", () => {
    const d = decideRoute({
      mode: "only_on_device",
      onDeviceAvailable: true,
      cloudConsent: true,
    });
    expect(d.action).toBe("on_device");
    expect(d.sdkMode).toBe("ONLY_ON_DEVICE");
  });

  it("locks and refuses when Nano is missing, even if the user consented to cloud", () => {
    const d = decideRoute({
      mode: "only_on_device",
      onDeviceAvailable: false,
      cloudConsent: true,
    });
    expect(d.action).toBe("blocked");
    expect(d.sdkMode).toBe("ONLY_ON_DEVICE");
  });

  it("asks before cloud when Nano is missing and there is no consent", () => {
    const d = decideRoute({
      mode: "ask_before_cloud",
      onDeviceAvailable: false,
      cloudConsent: false,
    });
    expect(d.action).toBe("ask");
    expect(d.sdkMode).toBeNull();
  });

  it("uses the cloud after explicit consent in ask mode", () => {
    const d = decideRoute({
      mode: "ask_before_cloud",
      onDeviceAvailable: false,
      cloudConsent: true,
    });
    expect(d.action).toBe("in_cloud");
    expect(d.sdkMode).toBe("ONLY_IN_CLOUD");
  });

  it("does not ask when Nano is available in ask mode", () => {
    const d = decideRoute({
      mode: "ask_before_cloud",
      onDeviceAvailable: true,
      cloudConsent: false,
    });
    expect(d.action).toBe("on_device");
    expect(d.sdkMode).toBe("ONLY_ON_DEVICE");
  });
});
