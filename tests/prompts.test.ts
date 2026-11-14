import { describe, expect, it } from "vitest";
import { buildPrompt } from "../src/lib/prompts";

describe("buildPrompt", () => {
  it("includes the user's text and forbids invented facts", () => {
    const p = buildPrompt("rewrite", "The rent is £950.");
    expect(p).toContain("The rent is £950.");
    expect(p).toMatch(/Do not invent/i);
    expect(p).toMatch(/Keep the meaning/i);
  });

  it("asks for JSON only on risk review", () => {
    const p = buildPrompt("risk", "I will pay tomorrow.");
    expect(p).toContain("Return ONLY a JSON object");
    expect(p).toContain("I will pay tomorrow.");
  });
});
