import { describe, expect, it } from "vitest";
import { SAMPLES } from "../src/lib/samples";
import { inspectSensitivity } from "../src/lib/sensitivity";

describe("demo samples", () => {
  it("has unique ids and non-empty text", () => {
    const ids = new Set(SAMPLES.map((s) => s.id));
    expect(ids.size).toBe(SAMPLES.length);
    for (const s of SAMPLES) expect(s.text.trim().length).toBeGreaterThan(50);
  });
  it("labels match the local sensitivity check", () => {
    for (const s of SAMPLES) {
      const sensitive = inspectSensitivity(s.text).sensitive;
      expect(sensitive).toBe(s.label.includes("(sensitive)"));
    }
  });
});
