-- =============================================================================
-- A weekly report of how NearShelf is being used.
--
-- Every Monday a scheduled job (src/app/api/cron/weekly-report) counts last
-- week's activity with weekly_report_stats(), saves it here, and emails it to
-- the admin. Real pharmacies only: demo pharmacies get one line of their own,
-- so pitches and pilot demos never inflate the real numbers.
-- =============================================================================

create table public.weekly_reports (
  week_start date primary key,           -- the Monday the week began (UTC)
  stats      jsonb not null,
  created_at timestamptz not null default now(),
  emailed_at timestamptz                 -- set once the email has gone
);

alter table public.weekly_reports enable row level security;

-- Admins read them on /admin. Only the server (secret key) writes them.
create policy "Admins can read weekly reports"
  on public.weekly_reports for select to authenticated
  using (public.is_platform_admin());


-- Counts for one week, from p_from up to (not including) p_to.
create or replace function public.weekly_report_stats(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with real_pharmacies as (
    select id, created_at from public.pharmacies where not public.is_demo_pharmacy(id)
  ),
  -- A broadcast is one ask that reaches several pharmacies: one row each.
  week_requests as (
    select r.*, coalesce(r.broadcast_id, r.id) as ask_id, public.is_demo_pharmacy(r.from_pharmacy_id) as demo
    from public.stock_requests r
    where r.created_at >= p_from and r.created_at < p_to
  ),
  real_requests as (select * from week_requests where not demo)
  select jsonb_build_object(
    'pharmacies',         (select count(*) from real_pharmacies),
    'pharmacies_new',     (select count(*) from real_pharmacies where created_at >= p_from and created_at < p_to),
    'staff',              (select count(*) from public.pharmacy_staff s join real_pharmacies p on p.id = s.pharmacy_id),
    'staff_new',          (select count(*) from public.pharmacy_staff s join real_pharmacies p on p.id = s.pharmacy_id
                            where s.created_at >= p_from and s.created_at < p_to),
    'asks',               (select count(distinct ask_id) from real_requests),
    'pharmacies_asked',   (select count(*) from real_requests),
    'answered',           (select count(*) from real_requests where responded_at is not null),
    'confirmed',          (select count(*) from real_requests where status = 'confirmed'),
    'median_answer_minutes', (select round((percentile_cont(0.5) within group
                                (order by extract(epoch from responded_at - created_at)) / 60)::numeric, 1)
                              from real_requests where responded_at is not null),
    'stock_confirmed',    (select count(*) from public.stock_status s join real_pharmacies p on p.id = s.pharmacy_id
                            where s.updated_at >= p_from and s.updated_at < p_to),
    'patient_views',      (select coalesce(sum(v.views), 0) from public.public_listing_views v
                            join real_pharmacies p on p.id = v.pharmacy_id
                            where v.day >= p_from::date and v.day < p_to::date),
    'pilot_requests_new', (select count(*) from public.pilot_requests where created_at >= p_from and created_at < p_to),
    'demo_asks',          (select count(distinct ask_id) from week_requests where demo),
    'waiting_staff',      (select count(*) from public.staff_applications where status = 'pending'),
    'waiting_clinicians', (select count(*) from public.clinician_applications where status = 'pending'),
    'waiting_pilot',      (select count(*) from public.pilot_requests where status = 'pending'),
    'nhs_latest_month',   (select max(month) from public.nhs_dispensing)
  );
$$;

revoke execute on function public.weekly_report_stats(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.weekly_report_stats(timestamptz, timestamptz) to service_role;
