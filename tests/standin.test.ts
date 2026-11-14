import { describe, expect, it } from "vitest";
import { createStandInEngine } from "../src/lib/standin";

describe("stand-in engine", () => {
  const engine = createStandInEngine();

  it("returns an on-device stand-in rewrite when Nano is available", async () => {
    const r = await engine.generate({
      action: "rewrite",
      text: "Can we move the call to Friday?",
      mode: "prefer_on_device",
      onDeviceAvailable: true,
      cloudConsent: false,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.standIn).toBe(true);
      expect(r.source).toBe("ON_DEVICE");
      expect(r.text).toMatch(/Friday/);
    }
  });

  it("refuses in locked mode when Nano is missing", async () => {
    const r = await engine.generate({
      action: "rewrite",
      text: "secret draft",
      mode: "only_on_device",
      onDeviceAvailable: false,
      cloudConsent: true,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.kind).toBe("blocked");
      expect(r.lamp).toBe("LOCKED");
    }
  });

  it("holds for consent in ask mode", async () => {
    const r = await engine.generate({
      action: "summarise",
      text: "A long note about the lease.",
      mode: "ask_before_cloud",
      onDeviceAvailable: false,
      cloudConsent: false,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.kind).toBe("ask");
      expect(r.lamp).toBe("WAITING");
    }
  });

  it("produces JSON for a risk review", async () => {
    const r = await engine.generate({
      action: "risk",
      text: "I promise to pay £400 on Monday.",
      mode: "prefer_on_device",
      onDeviceAvailable: true,
      cloudConsent: false,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      const parsed = JSON.parse(r.text) as { flags: unknown[] };
      expect(Array.isArray(parsed.flags)).toBe(true);
    }
  });

  it("rejects empty text", async () => {
    const r = await engine.generate({
      action: "shorten",
      text: "   ",
      mode: "prefer_on_device",
      onDeviceAvailable: true,
      cloudConsent: false,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.kind).toBe("error");
  });
});
