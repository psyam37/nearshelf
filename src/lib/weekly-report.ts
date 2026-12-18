// The weekly usage report: what the numbers mean, which week they cover, and
// the email. The counting happens in the database (weekly_report_stats), the
// schedule in src/app/api/cron/weekly-report, and /admin shows past weeks.
import "server-only";
import { z } from "zod";
import { formatMonth } from "@/lib/nhs-data";

export const weeklyStatsSchema = z.object({
  pharmacies: z.number(),
  pharmacies_new: z.number(),
  staff: z.number(),
  staff_new: z.number(),
  asks: z.number(),
  pharmacies_asked: z.number(),
  answered: z.number(),
  confirmed: z.number(),
  median_answer_minutes: z.number().nullable(),
  stock_confirmed: z.number(),
  patient_views: z.number(),
  pilot_requests_new: z.number(),
  demo_asks: z.number(),
  waiting_staff: z.number(),
  waiting_clinicians: z.number(),
  waiting_pilot: z.number(),
  nhs_latest_month: z.string().nullable(),
});
export type WeeklyStats = z.infer<typeof weeklyStatsSchema>;

/** Each line of the report, in order, grouped under a heading. */
export const REPORT_SECTIONS: {
  title: string;
  lines: { label: string; value: (s: WeeklyStats) => string }[];
}[] = [
  {
    title: "Pharmacies",
    lines: [
      {
        label: "Real pharmacies on NearShelf",
        value: (s) => withNew(s.pharmacies, s.pharmacies_new),
      },
      { label: "Staff signed up", value: (s) => withNew(s.staff, s.staff_new) },
    ],
  },
  {
    title: "Requests between pharmacies",
    lines: [
      { label: "Asks sent", value: (s) => `${s.asks}` },
      { label: "Pharmacies asked", value: (s) => `${s.pharmacies_asked}` },
      { label: "Answered", value: (s) => percentOf(s.answered, s.pharmacies_asked) },
      { label: "Confirmed they had it", value: (s) => `${s.confirmed}` },
      {
        label: "Typical time to answer",
        value: (s) => (s.median_answer_minutes === null ? "–" : `${s.median_answer_minutes} min`),
      },
    ],
  },
  {
    title: "Stock and patients",
    lines: [
      { label: "Medicines with stock confirmed", value: (s) => `${s.stock_confirmed}` },
      { label: "Patient views of public listings", value: (s) => `${s.patient_views}` },
    ],
  },
  {
    title: "Pilot",
    lines: [
      { label: "New pilot requests", value: (s) => `${s.pilot_requests_new}` },
      { label: "Asks made in the demo", value: (s) => `${s.demo_asks}` },
    ],
  },
  {
    title: "Waiting for you now",
    lines: [
      { label: "Staff applications", value: (s) => `${s.waiting_staff}` },
      { label: "GP practice pharmacists", value: (s) => `${s.waiting_clinicians}` },
      { label: "Pilot requests", value: (s) => `${s.waiting_pilot}` },
    ],
  },
  {
    title: "NHS data",
    lines: [
      {
        label: "Latest month on Insights",
        value: (s) => (s.nhs_latest_month ? formatMonth(s.nhs_latest_month) : "none yet"),
      },
    ],
  },
];

function withNew(total: number, added: number) {
  return added > 0 ? `${total} (+${added})` : `${total}`;
}

function percentOf(part: number, whole: number) {
  return whole === 0 ? `${part}` : `${part} (${Math.round((part / whole) * 100)}%)`;
}

/** The last full week, Monday 00:00 to Monday 00:00 UTC, before `now`. */
export function lastFullWeek(now: Date) {
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  to.setUTCDate(to.getUTCDate() - ((to.getUTCDay() + 6) % 7)); // back to Monday
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 7);
  return { from, to, start: from.toISOString().slice(0, 10) };
}

/** "8 Dec 2026", for a week's start date. */
export function formatWeek(start: string) {
  return new Date(`${start}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The email: a plain-text version and a simple HTML table, last week alongside. */
export function reportEmail(start: string, stats: WeeklyStats, previous: WeeklyStats | null) {
  const subject = `NearShelf weekly report: week of ${formatWeek(start)}`;
  const text = [
    subject,
    "",
    ...REPORT_SECTIONS.flatMap((section) => [
      section.title.toUpperCase(),
      ...section.lines.map(
        (line) =>
          `  ${line.label}: ${line.value(stats)}` +
          (previous ? ` (week before: ${line.value(previous)})` : ""),
      ),
      "",
    ]),
    "Real pharmacies only: demo pharmacies are left out, apart from the demo line.",
  ].join("\n");

  const cell = "padding:6px 10px;border-bottom:1px solid #e5e7eb;";
  const html = `<div style="font-family:Arial,sans-serif;color:#0e1d17;max-width:560px">
<h2 style="color:#1c5841;margin:0 0 4px">NearShelf weekly report</h2>
<p style="margin:0 0 16px;color:#6b7280">Week of ${formatWeek(start)}</p>
<table style="border-collapse:collapse;width:100%;font-size:14px">
<tr><th style="${cell}text-align:left"></th><th style="${cell}text-align:right">This week</th>${
    previous ? `<th style="${cell}text-align:right;color:#6b7280">Week before</th>` : ""
  }</tr>
${REPORT_SECTIONS.map(
  (section) =>
    `<tr><td colspan="3" style="padding:14px 10px 4px;font-weight:bold;color:#1c5841">${section.title}</td></tr>` +
    section.lines
      .map(
        (line) =>
          `<tr><td style="${cell}">${line.label}</td><td style="${cell}text-align:right;font-weight:bold">${line.value(stats)}</td>${
            previous
              ? `<td style="${cell}text-align:right;color:#6b7280">${line.value(previous)}</td>`
              : ""
          }</tr>`,
      )
      .join(""),
).join("\n")}
</table>
<p style="margin-top:16px;font-size:12px;color:#6b7280">Real pharmacies only: demo pharmacies are left out, apart from the demo line.</p>
</div>`;

  return { subject, text, html };
}

/**
 * Sends the report with Resend, if RESEND_API_KEY and REPORT_EMAIL_TO are set.
 * Returns false when email isn't set up; throws if Resend refuses.
 */
export async function sendReportEmail(
  start: string,
  email: { subject: string; text: string; html: string },
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.REPORT_EMAIL_TO;
  if (!apiKey || !to) return false;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // Vercel can run a job twice: the same key never sends twice in 24 hours.
      "Idempotency-Key": `nearshelf-weekly-report-${start}`,
    },
    body: JSON.stringify({
      // Resend's test sender, until nearshelf.co.uk is verified with Resend:
      // it only delivers to the email address on your Resend account.
      from: process.env.REPORT_EMAIL_FROM || "NearShelf <onboarding@resend.dev>",
      to,
      ...email,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend refused the email (${response.status}): ${await response.text()}`);
  }
  return true;
}
