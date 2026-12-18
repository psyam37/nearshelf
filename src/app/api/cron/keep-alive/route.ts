// GET /api/cron/keep-alive, daily.
// Supabase pauses free projects after a week without activity, which takes
// the whole site down. The one small query this runs counts as activity.
import { NextResponse, type NextRequest } from "next/server";
import { refuseUnlessScheduled } from "@/lib/cron";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const refused = refuseUnlessScheduled(request);
  if (refused) return refused;

  const supabase = await createClient();
  const { error } = await supabase.from("medicines").select("id").limit(1);
  if (error) {
    console.error("keep-alive query failed:", error);
    return NextResponse.json({ error: "The database didn't answer" }, { status: 502 });
  }

  return NextResponse.json({ ok: true, checkedAt: new Date().toISOString() });
}
