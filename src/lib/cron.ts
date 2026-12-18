// The scheduled jobs in src/app/api/cron, which Vercel runs (see vercel.json).
import "server-only";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Vercel sends CRON_SECRET as a bearer token with every scheduled call, so
 * nobody else can run a job. Returns the response to refuse with, or null if
 * the request really came from the scheduler.
 */
export function refuseUnlessScheduled(request: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET isn't set on the server" }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  return null;
}
