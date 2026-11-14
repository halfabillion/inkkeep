/** Sample drafts for demo mode. Fictional people and numbers only. */
export interface Sample {
  id: string;
  label: string;
  text: string;
}

export const SAMPLES: Sample[] = [
  {
    id: "meeting",
    label: "Client reply (ordinary)",
    text: `Dear Ms Patel,

Thanks for yesterday. I can do Thursday at 3pm, or Friday morning if that's easier.

The quote we discussed was £1,200 plus VAT, and I'd like to keep the work inside November if we can.

All the best,
Alex`,
  },
  {
    id: "bank",
    label: "Bank complaint (sensitive)",
    text: `To the complaints team,

On 3 November a payment of £640 left my account without my permission. My sort code is 20-45-77 and the card ending is shown on the statement as 4111 1111 1111 1111.

My National Insurance number is QQ 12 34 56 C if you need to confirm who I am. Please refund the payment and tell me what you will do to stop it happening again.

Regards,
Sam Carter`,
  },
  {
    id: "cover",
    label: "Cover letter (ordinary)",
    text: `Hello,

I'm applying for the operations analyst role. For three years I've run reporting for a small logistics firm, cutting the weekly close from two days to four hours by rebuilding our spreadsheets and adding simple checks.

I'd welcome the chance to talk about how I could help your team do the same.

Thanks,
Jordan`,
  },
];

export const DEFAULT_SAMPLE = SAMPLES[0];
