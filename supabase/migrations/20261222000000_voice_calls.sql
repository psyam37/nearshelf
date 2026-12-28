-- =============================================================================
-- NearShelf Voice, Phase 2: an AI phone call can answer a stock request.
--
-- 1. Opt-in: pharmacies.voice_calls_allowed, off unless switched on. Only
--    demo pharmacies are switched on, and (for now) only demo pharmacies can
--    be answered for, whatever the setting says.
-- 2. voice_calls: which requests a call answered, and what was said. No
--    transcripts, no audio. Rows are deleted after 30 days.
-- 3. voice_call_queue() and record_voice_answer(): only the voice service
--    (the secret key) can use them. The safety rules are checked here, in the
--    database, as well as in the voice service.
-- =============================================================================

-- 1. Opt-in ---------------------------------------------------------------------

alter table public.pharmacies
  add column voice_calls_allowed boolean not null default false;

update public.pharmacies set voice_calls_allowed = true where ods_code like 'DEMO%';


-- 2. What calls answered -----------------------------------------------------------

create table public.voice_calls (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references public.stock_requests (id) on delete cascade,
  from_pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  to_pharmacy_id   uuid not null references public.pharmacies (id) on delete cascade,
  stock_level      public.stock_level not null,
  hold             boolean not null,
  called_at        timestamptz not null default now(),
  check (not (hold and stock_level = 'out_of_stock'))
);

create index voice_calls_request_idx on public.voice_calls (request_id);
create index voice_calls_called_at_idx on public.voice_calls (called_at);

alter table public.voice_calls enable row level security;

create policy "The two pharmacies can see calls about their request"
  on public.voice_calls for select to authenticated
  using (public.is_staff_of(from_pharmacy_id) or public.is_staff_of(to_pharmacy_id));

-- No insert, update or delete policies: only record_voice_answer() writes.

-- So the asking pharmacy's screen updates when a call can't confirm or
-- decline (they have it, but couldn't hold one).
alter publication supabase_realtime add table public.voice_calls;


-- 3. For the voice service ---------------------------------------------------------

-- Requests a call could answer right now.
create or replace function public.voice_call_queue()
returns table (
  request_id         uuid,
  created_at         timestamptz,
  from_name          text,
  to_name            text,
  medicine_name      text,
  medicine_strength  text,
  medicine_form      text
)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.created_at, f.name, t.name, m.name, m.strength, m.form
  from public.stock_requests r
  join public.pharmacies f on f.id = r.from_pharmacy_id
  join public.pharmacies t on t.id = r.to_pharmacy_id
  join public.medicines m on m.id = r.medicine_id
  where public.request_state(r) = 'open'
    and t.voice_calls_allowed
    and public.is_demo_pharmacy(t.id)   -- Phase 2: demo pharmacies only
    and not m.is_controlled
  order by r.created_at desc
  limit 50;
$$;

-- Saves what the pharmacy said on the call:
--   out of stock                 -> request declined
--   in stock or low, will hold   -> request confirmed (reserved for 30 minutes)
--   in stock or low, won't hold  -> request stays open; the call is recorded
-- Their stock level is updated too. Returns the request's new state.
create or replace function public.record_voice_answer(
  p_request_id uuid,
  p_level public.stock_level,
  p_hold boolean
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.stock_requests;
  t public.pharmacies;
  controlled boolean;
begin
  -- Nothing is kept longer than 30 days.
  delete from public.voice_calls where called_at < now() - interval '30 days';

  select * into r from public.stock_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  select * into t from public.pharmacies where id = r.to_pharmacy_id;
  select is_controlled into controlled from public.medicines where id = r.medicine_id;

  if not t.voice_calls_allowed or not public.is_demo_pharmacy(t.id) then
    raise exception 'This pharmacy hasn''t agreed to AI phone calls' using errcode = '42501';
  end if;
  if controlled then
    raise exception 'AI phone calls can''t be about controlled drugs' using errcode = '42501';
  end if;
  if public.request_state(r) <> 'open' then
    raise exception 'This request is no longer waiting for an answer' using errcode = '22023';
  end if;
  if p_hold and p_level = 'out_of_stock' then
    raise exception 'Can''t hold something that''s out of stock' using errcode = '22023';
  end if;

  insert into public.stock_status (pharmacy_id, medicine_id, level)
    values (r.to_pharmacy_id, r.medicine_id, p_level)
    on conflict (pharmacy_id, medicine_id) do update set level = excluded.level;

  insert into public.voice_calls (request_id, from_pharmacy_id, to_pharmacy_id, stock_level, hold)
    values (r.id, r.from_pharmacy_id, r.to_pharmacy_id, p_level, p_hold);

  if p_level = 'out_of_stock' then
    update public.stock_requests set status = 'declined' where id = r.id;
  elsif p_hold then
    update public.stock_requests set status = 'confirmed' where id = r.id;
  end if;

  select * into r from public.stock_requests where id = p_request_id;
  return public.request_state(r);
end;
$$;

revoke execute on function public.voice_call_queue() from public, anon, authenticated;
grant execute on function public.voice_call_queue() to service_role;
revoke execute on function public.record_voice_answer(uuid, public.stock_level, boolean) from public, anon, authenticated;
grant execute on function public.record_voice_answer(uuid, public.stock_level, boolean) to service_role;
