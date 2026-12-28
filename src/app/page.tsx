import { Suspense } from "react";
import { connection } from "next/server";
import { FeatureBento } from "@/components/FeatureBento";
import { HomeHero } from "@/components/HomeHero";
import { HomeMotionLoader } from "@/components/HomeMotionLoader";
import { Card } from "@/components/ui";
import { hasEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import "./home.css";

export default function Home() {
  return (
    <main className="home flex-1">
      <HomeHero />

      <FeatureBento />
      <HomeMotionLoader />

      {process.env.NODE_ENV === "development" && (
        <section className="mx-auto max-w-5xl px-4 sm:px-6">
          <Card className="p-5">
            <h2 className="text-sm font-semibold">Setup check (only shown in development)</h2>
            <Suspense fallback={<p className="mt-3 text-sm text-muted">Checking database…</p>}>
              <SetupCheck />
            </Suspense>
          </Card>
        </section>
      )}
    </main>
  );
}

async function SetupCheck() {
  await connection(); // render at request time, not at build time

  if (!hasEnv()) {
    return (
      <CheckList
        items={[{ ok: false, text: "Supabase settings missing: copy .env.example to .env.local" }]}
      />
    );
  }

  const supabase = await createClient();
  const [pharmacies, medicines] = await Promise.all([
    supabase.from("pharmacies").select("*", { count: "exact", head: true }),
    supabase.from("medicines").select("*", { count: "exact", head: true }),
  ]);

  const dbError = pharmacies.error ?? medicines.error;
  // A head request has no response body, so a missing table can come back as
  // `count: null` with no error. Treat that as "tables not created yet".
  const tablesMissing = pharmacies.count === null || medicines.count === null;

  return (
    <CheckList
      items={[
        { ok: true, text: "Supabase settings found" },
        dbError
          ? { ok: false, text: `Database error: ${dbError.message}` }
          : tablesMissing
            ? {
                ok: false,
                text: "Tables not found: run the migration and seed.sql in the Supabase SQL Editor",
              }
            : {
                ok: true,
                text: `Database connected: ${pharmacies.count} pharmacies, ${medicines.count} medicines`,
              },
      ]}
    />
  );
}

function CheckList({ items }: { items: { ok: boolean; text: string }[] }) {
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {items.map((item) => (
        <li key={item.text} className="flex items-start gap-2">
          <span aria-hidden className={item.ok ? "text-emerald-600" : "text-rose-600"}>
            {item.ok ? "✓" : "✗"}
          </span>
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  );
}
