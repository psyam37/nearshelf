import { EmptyState } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { formatWeek, REPORT_SECTIONS, weeklyStatsSchema } from "@/lib/weekly-report";

/**
 * The last six weekly reports side by side, newest first. A job saves one
 * every Monday morning (api/cron/weekly-report). Only admins can read them.
 */
export async function WeeklyReports() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_reports")
    .select("week_start, stats")
    .order("week_start", { ascending: false })
    .limit(6);
  if (error) {
    // e.g. before the weekly_reports migration has run: keep the rest of /admin working.
    console.error("reading weekly reports failed:", error);
    return <EmptyState icon="inbox">Couldn’t load the weekly reports.</EmptyState>;
  }

  const weeks = data.flatMap((row) => {
    const stats = weeklyStatsSchema.safeParse(row.stats);
    return stats.success ? [{ start: row.week_start, stats: stats.data }] : [];
  });
  if (weeks.length === 0) {
    return <EmptyState icon="inbox">The first report arrives on Monday morning.</EmptyState>;
  }

  return (
    <div className="overflow-x-auto rounded-[1.25rem] border border-line bg-surface shadow-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left">
            <th className="p-3 font-semibold">Week of</th>
            {weeks.map((week) => (
              <th key={week.start} className="p-3 text-right font-semibold whitespace-nowrap">
                {formatWeek(week.start)}
              </th>
            ))}
          </tr>
        </thead>
        {REPORT_SECTIONS.map((section) => (
          <tbody key={section.title}>
            <tr>
              <th
                colSpan={weeks.length + 1}
                className="px-3 pt-4 pb-1 text-left text-xs font-semibold tracking-wide text-accent uppercase"
              >
                {section.title}
              </th>
            </tr>
            {section.lines.map((line) => (
              <tr key={line.label} className="border-t border-line">
                <td className="p-3 text-muted">{line.label}</td>
                {weeks.map((week) => (
                  <td key={week.start} className="p-3 text-right font-medium whitespace-nowrap">
                    {line.value(week.stats)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
