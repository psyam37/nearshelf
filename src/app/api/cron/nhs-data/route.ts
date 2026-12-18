// GET /api/cron/nhs-data, every Monday.
// The same NHS data refresh as the button on /admin, so Insights stays up to
// date without anyone pressing it. The NHSBSA publishes a new month about
// once a month; most weeks this just re-checks the newest two.
import { NextResponse, type NextRequest } from "next/server";
import { refuseUnlessScheduled } from "@/lib/cron";
import { syncNhsDispensing } from "@/lib/nhs-sync";
import { createAdminClient } from "@/lib/supabase/admin";

// Loading many months can take a few minutes.
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const refused = refuseUnlessScheduled(request);
  if (refused) return refused;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "SUPABASE_SECRET_KEY isn't set" }, { status: 500 });
  }

  const result = await syncNhsDispensing(admin);
  if (!result.ok) console.error("weekly NHS data refresh:", result.message);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
