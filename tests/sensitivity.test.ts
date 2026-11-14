import { describe, expect, it } from "vitest";
import { inspectSensitivity } from "../src/lib/sensitivity";

describe("inspectSensitivity", () => {
  it("treats ordinary prose as not sensitive", () => {
    const r = inspectSensitivity(
      "Dear team, please find attached the agenda for Thursday's meeting in London.",
    );
    expect(r.sensitive).toBe(false);
    expect(r.hits).toEqual([]);
  });

  it("flags a Luhn-valid card-like number", () => {
    // Visa test pattern 4111 1111 1111 1111 (public test number, Luhn-valid).
    const r = inspectSensitivity("Please charge 4111 1111 1111 1111 and post the receipt.");
    expect(r.sensitive).toBe(true);
    expect(r.hits.some((h) => h.id === "card")).toBe(true);
  });

  it("does not flag a random 16-digit number that fails Luhn", () => {
    const r = inspectSensitivity("Reference 1234 5678 9012 3456 is the ticket number.");
    expect(r.hits.some((h) => h.id === "card")).toBe(false);
  });

  it("flags an IBAN-like number", () => {
    const r = inspectSensitivity("Please pay GB29NWBK60161331926819 today.");
    expect(r.hits.some((h) => h.id === "iban")).toBe(true);
  });

  it("flags a UK NI-like number", () => {
    const r = inspectSensitivity("NI number AB 12 34 56 C is on the form.");
    expect(r.hits.some((h) => h.id === "ni")).toBe(true);
  });

  it("flags password-assignment language", () => {
    const r = inspectSensitivity("The temporary password: hunter2 stays in this draft.");
    expect(r.hits.some((h) => h.id === "secret")).toBe(true);
  });

  it("flags medical wording", () => {
    const r = inspectSensitivity("Following my diagnosis last March, I need to rearrange.");
    expect(r.hits.some((h) => h.id === "medical")).toBe(true);
  });

  it("flags a sort code next to an account number", () => {
    const r = inspectSensitivity("Sort code 20-44-86 account 12345678 for the refund.");
    expect(r.hits.some((h) => h.id === "sortcode")).toBe(true);
  });
});
