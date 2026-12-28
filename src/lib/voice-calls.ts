// AI phone calls about stock requests. Server only.
//
// Calls are only for DEMO pharmacies for now, and the person at the screen
// plays the pharmacy that picks up: no real phone rings. The database checks
// the same rules again when an answer is saved (record_voice_answer).
import "server-only";
import type { Answer } from "@/lib/call-script";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type VoiceCall = { stock_level: string; hold: boolean };

/** What calls have answered, by request. */
export async function loadVoiceCalls(pharmacyId: string): Promise<Map<string, VoiceCall>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("voice_calls")
    .select("request_id, stock_level, hold, called_at")
    .or(`from_pharmacy_id.eq.${pharmacyId},to_pharmacy_id.eq.${pharmacyId}`)
    .order("called_at");
  // Calls are an extra: if they can't be read, the requests still show.
  if (error) console.error("voice calls failed to load:", error);
  // Newest last, so it wins.
  return new Map((data ?? []).map((c) => [c.request_id, c]));
}

/** The ids of my pharmacy's unanswered requests that a call may ask about. */
export async function loadCallableRequests(pharmacyId: string): Promise<Set<string>> {
  // Without the secret key an answer couldn't be saved, so don't offer calls.
  if (!process.env.SUPABASE_SECRET_KEY) return new Set();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stock_requests")
    .select(
      `id, medicine:medicines(is_controlled),
       to:pharmacies!stock_requests_to_pharmacy_id_fkey(ods_code, voice_calls_allowed)`,
    )
    .eq("from_pharmacy_id", pharmacyId)
    .eq("status", "pending");
  if (error) {
    console.error("callable requests failed to load:", error);
    return new Set();
  }
  return new Set(
    data
      .filter(
        (r) =>
          r.to.voice_calls_allowed &&
          r.to.ods_code?.startsWith("DEMO") &&
          !r.medicine.is_controlled,
      )
      .map((r) => r.id),
  );
}

export type SaveResult = { ok: true; state: string } | { ok: false; message: string };

/**
 * Saves what the pharmacy said on a call. The caller must already have checked
 * that the signed-in user's pharmacy (`pharmacyId`) sent this request.
 */
export async function recordCallAnswer(
  pharmacyId: string,
  requestId: string,
  { level, hold }: Answer,
): Promise<SaveResult> {
  const callable = await loadCallableRequests(pharmacyId);
  if (!callable.has(requestId)) {
    return { ok: false, message: "This request can't be answered by a call any more." };
  }
  const admin = createAdminClient();
  if (!admin) return { ok: false, message: "Calls aren't set up here." };

  const { data, error } = await admin.rpc("record_voice_answer", {
    p_request_id: requestId,
    p_level: level,
    p_hold: hold,
  });
  if (error) {
    // 22023: someone answered on screen while the call was going on.
    if (error.code === "22023") {
      return { ok: false, message: "This request was already answered." };
    }
    console.error("saving a call's answer failed:", error);
    return { ok: false, message: "Couldn't save the answer. Try again." };
  }
  return { ok: true, state: data };
}
