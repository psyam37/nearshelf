// Runs once before the tests: checks the test database is ready, clears what
// the last run left behind, and makes an admin account with a new password.
// playwright.config.ts has already refused to run against the live database.
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/database.types";

export const ADMIN_EMAIL = "e2e-admin@example.com";

export default async function globalSetup() {
  const db = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { count, error } = await db
    .from("pharmacies")
    .select("id", { count: "exact", head: true })
    .like("ods_code", "DEMO%");
  if (error) throw new Error(`Can't read the test database: ${error.message}`);
  if (!count) throw new Error("The test database has no demo pharmacies. Load supabase/seed.sql.");

  // Clear the last run: its pilot requests and their demo accounts.
  const { data: requests, error: readError } = await db
    .from("pilot_requests")
    .select("id, demo_user_id");
  if (readError) throw new Error(readError.message);
  for (const request of requests) {
    if (request.demo_user_id) await db.auth.admin.deleteUser(request.demo_user_id);
    await db.from("pilot_requests").delete().eq("id", request.id);
  }

  // A new password each run, kept only in memory for this run.
  const password = randomBytes(24).toString("base64url");
  const { data: users, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw new Error(listError.message);
  const existing = users.users.find((user) => user.email === ADMIN_EMAIL);
  const account = existing
    ? await db.auth.admin.updateUserById(existing.id, { password })
    : await db.auth.admin.createUser({ email: ADMIN_EMAIL, password, email_confirm: true });
  if (account.error) throw new Error(account.error.message);

  const { error: adminError } = await db
    .from("platform_admins")
    .upsert({ user_id: account.data.user.id });
  if (adminError) throw new Error(adminError.message);

  process.env.E2E_ADMIN_PASSWORD = password;
}
