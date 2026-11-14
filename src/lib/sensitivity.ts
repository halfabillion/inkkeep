import type { SensitivityHit, SensitivityReport } from "../types";

/**
 * Local, non-model heuristics. These run in the browser and never leave the machine.
 * They are deliberately conservative: a hit is a recommendation to Lock, not a guarantee
 * of a real credential, and a miss is not a guarantee of safety.
 */

interface Rule {
  id: string;
  label: string;
  // Returns excerpts to highlight, or an empty array.
  find: (text: string) => string[];
}

function luhnOk(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return digits.length >= 13 && digits.length <= 19 && sum % 10 === 0;
}

const RULES: Rule[] = [
  {
    id: "card",
    label: "Payment-card-like number",
    find: (text) => {
      const out: string[] = [];
      const re = /\b(?:\d[ -]?){13,19}\b/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const digits = m[0].replace(/\D/g, "");
        if (luhnOk(digits)) out.push(m[0].trim());
      }
      return out;
    },
  },
  {
    id: "iban",
    label: "IBAN-like number",
    find: (text) => {
      const out: string[] = [];
      const re = /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const compact = m[0].replace(/\s+/g, "");
        if (compact.length >= 15 && compact.length <= 34) out.push(m[0]);
      }
      return out;
    },
  },
  {
    id: "ni",
    label: "UK National Insurance-like number",
    find: (text) => {
      const out: string[] = [];
      const re = /\b[A-CEGHJ-PR-TW-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) out.push(m[0]);
      return out;
    },
  },
  {
    id: "sortcode",
    label: "UK sort-code-like number next to an account number",
    find: (text) => {
      const out: string[] = [];
      const re = /\b\d{2}-\d{2}-\d{2}\b(?:\s*(?:acct|account|acc)?\s*\d{6,8})?/gi;
      const acc = /\b(?:sort code|sort-code)\b/i.test(text);
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        if (acc || /acc/i.test(m[0])) out.push(m[0].trim());
      }
      return out;
    },
  },
  {
    id: "secret",
    label: "Password or API-key language",
    find: (text) => {
      const out: string[] = [];
      const re =
        /\b(?:password|passwd|api[_ -]?key|secret[_ -]?key|private[_ -]?key|bearer)\s*[:=]\s*\S+/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) out.push(m[0].slice(0, 48));
      return out;
    },
  },
  {
    id: "medical",
    label: "Medical or diagnosis language",
    find: (text) => {
      if (
        /\b(?:diagnosis|diagnosed|prescription|nhs number|medical record|patient id)\b/i.test(
          text,
        )
      ) {
        return ["medical wording in this draft"];
      }
      return [];
    },
  },
];

export function inspectSensitivity(text: string): SensitivityReport {
  const hits: SensitivityHit[] = [];
  const seen = new Set<string>();
  for (const rule of RULES) {
    for (const excerpt of rule.find(text)) {
      const key = `${rule.id}:${excerpt}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({ id: rule.id, label: rule.label, excerpt });
    }
  }
  return { sensitive: hits.length > 0, hits };
}
