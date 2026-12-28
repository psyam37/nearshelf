-- =============================================================================
-- Tests for NearShelf Voice (AI phone calls answering requests).
--
-- Run in the Supabase SQL Editor of the TEST project. Acts as
-- hoxton@example.com (demo staff at DEMO01), then ALWAYS undoes everything by
-- finishing with an "error" listing the results.
-- =============================================================================
do $$
declare
  hox uuid := (select id from public.pharmacies where ods_code = 'DEMO01');
  d2 uuid := (select id from public.pharmacies where ods_code = 'DEMO02');
  d3 uuid := (select id from public.pharmacies where ods_code = 'DEMO03');
  d4 uuid := (select id from public.pharmacies where ods_code = 'DEMO04');
  med uuid := (select id from public.medicines where not is_controlled order by name limit 1);
  user_h uuid := (select id from auth.users where email = 'hoxton@example.com');
  cd uuid;
  real_a uuid;
  real_b uuid;
  req_hold uuid;
  req_out uuid;
  req_low uuid;
  req_real uuid;
  req_cd uuid;
  state text;
  r public.stock_requests;
  lvl public.stock_level;
  results text := '';
  n integer;
begin
  if user_h is null then
    raise exception 'Create the test account hoxton@example.com first.';
  end if;

  -- Setup, as the database owner (like the voice service's secret key).
  insert into public.medicines (name, strength, form, equivalence_group, is_controlled)
    values ('Test Controlled Drug', '10mg', 'tablets', 'Test Controlled Drug', true)
    returning id into cd;
  insert into public.pharmacies (ods_code, name, address_line, town, postcode, location, voice_calls_allowed)
    values ('TEST91', 'Real Test A', '1 Real Street', 'London', 'N1 6AB',
            st_setsrid(st_makepoint(-0.0815, 51.5276), 4326)::geography, false)
    returning id into real_a;
  -- Opted in, but not a demo pharmacy: Phase 2 still refuses it.
  insert into public.pharmacies (ods_code, name, address_line, town, postcode, location, voice_calls_allowed)
    values ('TEST90', 'Real Test B', '2 Real Street', 'London', 'N1 6AB',
            st_setsrid(st_makepoint(-0.0820, 51.5280), 4326)::geography, true)
    returning id into real_b;

  delete from public.stock_requests
    where from_pharmacy_id = hox and to_pharmacy_id in (d2, d3, d4) and medicine_id in (med, cd);
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id)
    values (hox, d2, med) returning id into req_hold;
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id)
    values (hox, d3, med) returning id into req_out;
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id)
    values (hox, d4, med) returning id into req_low;
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id)
    values (real_a, real_b, med) returning id into req_real;
  insert into public.stock_requests (from_pharmacy_id, to_pharmacy_id, medicine_id)
    values (hox, d2, cd) returning id into req_cd;

  -- 1. Demo pharmacies are opted in; new pharmacies aren't.
  results := results || format(E'\n1. Demo opted in, new pharmacies not: %s',
    case when (select voice_calls_allowed from public.pharmacies where id = d2)
          and not (select voice_calls_allowed from public.pharmacies where id = real_a)
         then 'PASS' else 'FAIL' end);

  -- 2. The queue has the demo requests, not the real one or the controlled drug.
  results := results || format(E'\n2. Queue: demo yes, real no, controlled no: %s',
    case when exists (select 1 from public.voice_call_queue() q where q.request_id = req_hold)
          and not exists (select 1 from public.voice_call_queue() q where q.request_id in (req_real, req_cd))
         then 'PASS' else 'FAIL' end);

  -- 3. In stock and they'll hold one: confirmed and reserved.
  state := public.record_voice_answer(req_hold, 'in_stock', true);
  select * into r from public.stock_requests where id = req_hold;
  select level into lvl from public.stock_status where pharmacy_id = d2 and medicine_id = med;
  results := results || format(E'\n3. In stock + hold -> %s, reserved, level %s: %s', state, lvl,
    case when state = 'held' and r.status = 'confirmed' and r.reserved_until > now() and lvl = 'in_stock'
         then 'PASS' else 'FAIL' end);

  -- 4. Out of stock: declined.
  state := public.record_voice_answer(req_out, 'out_of_stock', false);
  select level into lvl from public.stock_status where pharmacy_id = d3 and medicine_id = med;
  results := results || format(E'\n4. Out of stock -> %s, level %s: %s', state, lvl,
    case when state = 'declined' and lvl = 'out_of_stock' then 'PASS' else 'FAIL' end);

  -- 5. Low, and they won't hold one: the request stays open, the call is recorded.
  state := public.record_voice_answer(req_low, 'low', false);
  results := results || format(E'\n5. Low, no hold -> %s, call recorded: %s', state,
    case when state = 'open'
          and exists (select 1 from public.voice_calls where request_id = req_low and stock_level = 'low' and not hold)
         then 'PASS' else 'FAIL' end);

  -- 6. A request that's already answered can't be answered again.
  begin
    perform public.record_voice_answer(req_hold, 'out_of_stock', false);
    results := results || E'\n6. Answering twice refused: FAIL';
  exception when invalid_parameter_value then
    results := results || E'\n6. Answering twice refused: PASS';
  end;

  -- 7. A real pharmacy is refused, even if it has opted in (Phase 2).
  begin
    perform public.record_voice_answer(req_real, 'in_stock', true);
    results := results || E'\n7. Real pharmacy refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n7. Real pharmacy refused: PASS';
  end;

  -- 8. Never about controlled drugs.
  begin
    perform public.record_voice_answer(req_cd, 'in_stock', true);
    results := results || E'\n8. Controlled drug refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n8. Controlled drug refused: PASS';
  end;

  -- 9. Can't hold something that's out of stock.
  begin
    perform public.record_voice_answer(req_low, 'out_of_stock', true);
    results := results || E'\n9. Holding out-of-stock refused: FAIL';
  exception when invalid_parameter_value then
    results := results || E'\n9. Holding out-of-stock refused: PASS';
  end;

  -- Now as hoxton@example.com, signed in to NearShelf.
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_h, 'role', 'authenticated')::text, true);

  -- 10. Hoxton sees the calls about its own requests.
  select count(*) into n from public.voice_calls where request_id in (req_hold, req_out, req_low);
  results := results || format(E'\n10. Asking pharmacy sees its 3 calls (%s): %s', n,
    case when n = 3 then 'PASS' else 'FAIL' end);

  -- 11. Signed-in users can't save an answer...
  begin
    perform public.record_voice_answer(req_low, 'in_stock', true);
    results := results || E'\n11. Saving without the secret key refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n11. Saving without the secret key refused: PASS';
  end;

  -- 12. ...or read the queue...
  begin
    perform public.voice_call_queue();
    results := results || E'\n12. Queue without the secret key refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n12. Queue without the secret key refused: PASS';
  end;

  -- 13. ...or write call records themselves.
  begin
    insert into public.voice_calls (request_id, from_pharmacy_id, to_pharmacy_id, stock_level, hold)
      values (req_low, hox, d4, 'in_stock', true);
    results := results || E'\n13. Writing call records refused: FAIL';
  exception when insufficient_privilege then
    results := results || E'\n13. Writing call records refused: PASS';
  end;

  raise exception 'TEST RESULTS (nothing was saved):%', results;
end;
$$;
