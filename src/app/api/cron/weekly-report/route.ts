// GET /api/cron/weekly-report, every Monday morning.
// Counts last week's activity, saves it for /admin, and emails it once.
import { NextResponse, type NextRequest } from "next/server";
import { refuseUnlessScheduled } from "@/lib/cron";
import { createAdminClient } from "@/lib/supabase/admin";
import { lastFullWeek, reportEmail, sendReportEmail, weeklyStatsSchema } from "@/lib/weekly-report";

export async function GET(request: NextRequest) {
  const refused = refuseUnlessScheduled(request);
  if (refused) return refused;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "SUPABASE_SECRET_KEY isn't set" }, { status: 500 });
  }

  // Last week, and the week before it to compare with.
  const week = lastFullWeek(new Date());
  const before = lastFullWeek(week.from);
  const [current, previous] = await Promise.all([
    admin.rpc("weekly_report_stats", {
      p_from: week.from.toISOString(),
      p_to: week.to.toISOString(),
    }),
    admin.rpc("weekly_report_stats", {
      p_from: before.from.toISOString(),
      p_to: before.to.toISOString(),
    }),
  ]);
  if (current.error || previous.error) {
    console.error("weekly report stats failed:", current.error ?? previous.error);
    return NextResponse.json({ error: "Couldn't count last week" }, { status: 502 });
  }
  const stats = weeklyStatsSchema.parse(current.data);
  const previousStats = weeklyStatsSchema.parse(previous.data);

  // Saving again (Vercel can run a job twice) just refreshes the numbers.
  const { data: saved, error: saveError } = await admin
    .from("weekly_reports")
    .upsert({ week_start: week.start, stats })
    .select("emailed_at")
    .single();
  if (saveError) {
    console.error("saving weekly report failed:", saveError);
    return NextResponse.json({ error: "Couldn't save the report" }, { status: 502 });
  }

  let emailed = Boolean(saved.emailed_at);
  if (!emailed) {
    try {
      emailed = await sendReportEmail(week.start, reportEmail(week.start, stats, previousStats));
    } catch (error) {
      console.error("weekly report email failed:", error);
      return NextResponse.json(
        { ok: false, week: week.start, error: "Saved, but the email failed" },
        { status: 502 },
      );
    }
    if (emailed) {
      await admin
        .from("weekly_reports")
        .update({ emailed_at: new Date().toISOString() })
        .eq("week_start", week.start);
    }
  }

  return NextResponse.json({ ok: true, week: week.start, emailed });
}
