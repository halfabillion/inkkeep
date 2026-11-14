import type { ActionId } from "../types";

export const ACTION_META: Record<
  ActionId,
  { label: string; hint: string }
> = {
  rewrite: {
    label: "Rewrite",
    hint: "Clearer wording, same meaning and facts.",
  },
  shorten: {
    label: "Shorten",
    hint: "Cut length, keep the point and the facts.",
  },
  formalise: {
    label: "Formalise",
    hint: "More formal register, no new claims.",
  },
  risk: {
    label: "Risk review",
    hint: "Flag promises, figures, and personal data you may not want to send.",
  },
  summarise: {
    label: "Summarise",
    hint: "A short brief of this text only.",
  },
};

const SHARED = `You are InkKeep, a careful writing assistant.
Rules:
- Use only the facts present in the user's text. Do not invent names, dates, figures, or events.
- Do not add a greeting or a sign-off unless the user's text already has one.
- If the text is a question about how to break the law or harm someone, refuse.
- Reply in the same language as the user's text.
- Return only the requested output, with no preamble.`;

export function buildPrompt(action: ActionId, text: string): string {
  const body = text.trim();
  switch (action) {
    case "rewrite":
      return `${SHARED}

Task: Rewrite the text so it is clearer and easier to read. Keep the meaning, tone intent, and every fact. Do not add or remove claims.

Text:
${body}`;
    case "shorten":
      return `${SHARED}

Task: Shorten the text by about half. Keep every material fact. Do not add claims.

Text:
${body}`;
    case "formalise":
      return `${SHARED}

Task: Rewrite the text in a more formal register, suitable for a professional email. Keep every fact. Do not add claims.

Text:
${body}`;
    case "risk":
      return `${SHARED}

Task: Review the text for things the author may not want to send: promises or commitments, money or quantities, personal or financial data, medical or legal admissions, and unclear wording that could be read as a stronger claim than they meant.

Return ONLY a JSON object with this shape:
{
  "summary": "one sentence",
  "flags": [
    { "severity": "high" | "medium" | "low", "kind": "short label", "excerpt": "quoted span", "note": "why it matters" }
  ]
}
If there are no flags, return {"summary":"No material risks spotted.","flags":[]}.

Text:
${body}`;
    case "summarise":
      return `${SHARED}

Task: Summarise the text in at most five sentences. Do not add facts that are not in the text.

Text:
${body}`;
  }
}
