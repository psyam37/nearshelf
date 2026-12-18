-- =============================================================================
-- Tests for the weekly report.
--
-- Run in the Supabase SQL Editor. Acts as hoxton@example.com (demo staff, not
-- an admin), then ALWAYS undoes everything by finishing with an "error"
-- listing the results.
-- =============================================================================
do $$
declare
  hox uuid := (select id from public.pharmacies where ods_code = 'DEMO01');
  old uuid := (select id from public.pharmacies where ods_code = 'DEMO02');
  med uuid := (select id from public.medicines order by name limit 1);
  user_h uuid := (select id from auth.users where email = 'hoxton@example.com');
  real_a uuid;
  real_b uuid;
  req uuid;
  -- Only this transaction's rows: inside it, now() never changes.
  week_from timestamptz := now();
  week_to timestamptz := now() + interval '1 second';
  stats jsonb;
  results text := '';
  n integer;
begin
  if user_h is null then
    raise exception 'Create the test account hoxton@example.com first.';
  end if;

  -- Setup, as the database owner: two real pharmacies, a broadcast-style ask
  -- from one to the other that's confirmed, a demo ask, patient views and a
  -- pilot request.
  delete from public.platform_admins where user_id = user_h;
  insert into public.pharmacies (ods_code, name, address_line, town, postcode, location)
    values ('TEST93', 'Real Test A', '1 Real Street', 'London', 'N1 6AB',
            st_setsrid(st_makepoint(-0.0815, 51.5276), 4326)::geography)
    returning id into real_a;
  insert into public.pharmacies (ods_code, name, address_line, town, postcode, location)
    values ('TEST92', 'Real Test B', '2 Real Street', 'London', 'N1 6AB',
            st_setsrid(st_makepoint(-0.0820, 51.5280), 4326)::geography)
    returning id into real_b;
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id)
    values (real_a, real_b, med) returning id into req;
  update public.stock_requests set status = 'confirmed' where id = req;
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id) values (hox, old, med);
  insert into public.public_listing_views (pharmacy_id, medicine_id, day, views) values
    (real_a, med, current_date, 7), (hox, med, current_date, 100)
    on conflict (pharmacy_id, medicine_id, day) do update set views = excluded.views;
  insert into public.pilot_requests (contact_name, role, pharmacy_name, postcode, email)
    values ('Test Contact', 'Pharmacist', 'Test Pharmacy', 'NG1 5FS', 'test@example.com');

  stats := public.weekly_report_stats(week_from, week_to);

  -- 1. New real pharmacies counted; demo ones never.
  results := results || format(E'\n1. 2 new real pharmacies counted (%s): %s', stats->>'pharmacies_new',
    case when (stats->>'pharmacies_new')::int = 2 then 'PASS' else 'FAIL' end);
  select count(*) into n from public.pharmacies where ods_code not like 'DEMO%';
  results := results || format(E'\n2. Total excludes demo pharmacies (%s of %s): %s', stats->>'pharmacies', n,
    case when (stats->>'pharmacies')::int = n then 'PASS' else 'FAIL' end);

  -- 3. The real ask is counted, answered and confirmed; the demo ask separately.
  results := results || format(E'\n3. Real ask counted, answered, confirmed (%s/%s/%s): %s',
    stats->>'asks', stats->>'answered', stats->>'confirmed',
    case when (stats->>'asks')::int = 1 and (stats->>'answered')::int = 1 and (stats->>'confirmed')::int = 1
         then 'PASS' else 'FAIL' end);
  results := results || format(E'\n4. Demo ask kept apart (%s): %s', stats->>'demo_asks',
    case when (stats->>'demo_asks')::int = 1 then 'PASS' else 'FAIL' end);

  -- 5. Patient views: real pharmacies only. (Today's views from earlier in the
  -- day count too, so compare with the table rather than a fixed number.)
  select coalesce(sum(v.views), 0) into n from public.public_listing_views v
    join public.pharmacies p on p.id = v.pharmacy_id
    where v.day = current_date and p.ods_code not like 'DEMO%';
  results := results || format(E'\n5. Patient views exclude demo pharmacies (%s): %s', stats->>'patient_views',
    case when (stats->>'patient_views')::int = n and n >= 7 then 'PASS' else 'FAIL' end);

  results := results || format(E'\n6. New pilot request counted (%s): %s', stats->>'pilot_requests_new',
    case when (stats->>'pilot_requests_new')::int = 1 then 'PASS' else 'FAIL' end);

  -- Saved by the server, for the next tests.
  insert into public.weekly_reports (week_start, stats) values ('2000-01-03', stats);

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_h, 'role', 'authenticated')::text, true);

  -- 7. Non-admins can't read the reports.
  select count(*) into n from public.weekly_reports;
  results := results || format(E'\n7. Non-admin sees %s reports: %s', n, case when n = 0 then 'PASS' else 'FAIL' end);

  -- 8. Only the server can count.
  begin
    perform public.weekly_report_stats(week_from, week_to);
    results := results || E'\n8. Counting without the secret key refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n8. Counting without the secret key refused: PASS';
  end;

  -- 9. Signed-in users can't write a report.
  begin
    insert into public.weekly_reports (week_start, stats) values ('2000-01-10', '{}');
    results := results || E'\n9. Writing a report refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n9. Writing a report refused: PASS';
  end;

  raise exception 'TEST RESULTS (nothing was saved):%', results;
end;
$$;
