-- Jelly's Math Reef: progress storage (one row per child).
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- Safe to run more than once.

create extension if not exists pgcrypto with schema extensions;

-- One row per child: a nickname, a hashed 4-digit PIN, and all saved state as JSON.
create table if not exists public.kids (
  username     text primary key check (username ~ '^[a-z0-9_]{2,20}$'),
  pin_hash     text not null,
  state        jsonb not null default '{}'::jsonb,
  fails        int not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Lock the table: the public key can NOT read or write it directly.
-- The app can only call the three functions below.
alter table public.kids enable row level security;
revoke all on public.kids from anon, authenticated;

-- Internal helper: checks a PIN, counts wrong tries, locks for 15 minutes after 8 wrong tries.
create or replace function public.kid_check(p_username text, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare k public.kids;
begin
  select * into k from public.kids where username = lower(trim(p_username));
  if not found then return 'not_found'; end if;
  if k.locked_until is not null and k.locked_until > now() then return 'locked'; end if;
  if k.pin_hash = crypt(p_pin, k.pin_hash) then
    update public.kids set fails = 0, locked_until = null where username = k.username;
    return 'ok';
  end if;
  update public.kids
     set locked_until = case when fails + 1 >= 8 then now() + interval '15 minutes' else null end,
         fails        = case when fails + 1 >= 8 then 0 else fails + 1 end
   where username = k.username;
  return 'bad_pin';
end $$;

-- Sign in: returns the saved state if the name and PIN match.
create or replace function public.kid_login(p_username text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s text; st jsonb;
begin
  s := public.kid_check(p_username, p_pin);
  if s <> 'ok' then return jsonb_build_object('ok', false, 'error', s); end if;
  select state into st from public.kids where username = lower(trim(p_username));
  return jsonb_build_object('ok', true, 'state', st);
end $$;

-- New player: creates the row (optionally with the progress already on this device).
create or replace function public.kid_create(p_username text, p_pin text, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare u text := lower(trim(coalesce(p_username, '')));
begin
  if u !~ '^[a-z0-9_]{2,20}$' then return jsonb_build_object('ok', false, 'error', 'bad_name'); end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then return jsonb_build_object('ok', false, 'error', 'bad_pin_format'); end if;
  if p_state is not null and jsonb_typeof(p_state) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_state'); end if;
  begin
    insert into public.kids (username, pin_hash, state)
    values (u, crypt(p_pin, gen_salt('bf')), coalesce(p_state, '{}'::jsonb));
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'taken');
  end;
  return jsonb_build_object('ok', true);
end $$;

-- Save: replaces the child's saved state (the app merges before saving, so nothing is lost).
create or replace function public.kid_save(p_username text, p_pin text, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s text;
begin
  if p_state is null or jsonb_typeof(p_state) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_state'); end if;
  if pg_column_size(p_state) > 200000 then return jsonb_build_object('ok', false, 'error', 'too_big'); end if;
  s := public.kid_check(p_username, p_pin);
  if s <> 'ok' then return jsonb_build_object('ok', false, 'error', s); end if;
  update public.kids set state = p_state, updated_at = now() where username = lower(trim(p_username));
  return jsonb_build_object('ok', true);
end $$;

-- Only these three functions are public. The helper is not.
revoke all on function public.kid_check(text, text) from public, anon, authenticated;
revoke all on function public.kid_login(text, text) from public;
revoke all on function public.kid_create(text, text, jsonb) from public;
revoke all on function public.kid_save(text, text, jsonb) from public;
grant execute on function public.kid_login(text, text) to anon;
grant execute on function public.kid_create(text, text, jsonb) to anon;
grant execute on function public.kid_save(text, text, jsonb) to anon;

-- ===== Your worksheet (look at these in Table Editor; export as CSV if you like) =====
-- Parent-only: the public key cannot read these.

-- One row per child per lesson.
create or replace view public.progress_worksheet with (security_invoker = on) as
select k.username,
       t.key                                                  as lesson,
       coalesce(jsonb_array_length(k.state->'done'->t.key), 0) as pages_done,
       (t.value->>'asked')::int                               as questions_answered,
       (t.value->>'first')::int                               as first_try_correct,
       round(100.0 * (t.value->>'first')::int / nullif((t.value->>'asked')::int, 0)) as pct_first_try,
       (t.value->>'level')::int                               as last_level_0_easy_2_tricky,
       t.value->>'last'                                       as last_played
from public.kids k
cross join lateral jsonb_each(coalesce(k.state->'tally', '{}'::jsonb)) t;

-- One row per child.
create or replace view public.kid_summary with (security_invoker = on) as
select k.username,
       k.state->>'last'                                   as last_played,
       (select count(*) from jsonb_each(coalesce(k.state->'done','{}'::jsonb)) d,
               jsonb_array_elements(d.value))             as pages_done_total,
       (select coalesce(sum((v.value->>'asked')::int), 0) from jsonb_each(coalesce(k.state->'tally','{}'::jsonb)) v) as questions_answered,
       (select coalesce(sum((v.value->>'first')::int), 0) from jsonb_each(coalesce(k.state->'tally','{}'::jsonb)) v) as first_try_correct,
       k.state->'best'                                    as game_best_scores,
       k.updated_at
from public.kids k;

revoke all on public.progress_worksheet from anon, authenticated;
revoke all on public.kid_summary from anon, authenticated;

-- Weekly Workbooks results: one row per child per workbook.
create or replace view public.workbook_results with (security_invoker = on) as
select k.username,
       w.key                                    as workbook,
       (w.value->>'done')::boolean              as submitted,
       (w.value->>'score')::int                 as last_score,
       (w.value->>'best')::int                  as best_score,
       10                                       as out_of,
       (w.value->>'tries')::int                 as times_submitted,
       w.value->>'at'                           as last_submitted
from public.kids k
cross join lateral jsonb_each(coalesce(k.state->'wb', '{}'::jsonb)) w;

-- Weekly Workbooks, question by question (latest submission): which were right, and what was typed.
create or replace view public.workbook_questions with (security_invoker = on) as
select k.username,
       w.key                                    as workbook,
       q.n                                      as question,
       (w.value->'res'->>(q.n - 1)) = '1'       as correct,
       w.value->'a'->>(q.n - 1)                 as answer_given
from public.kids k
cross join lateral jsonb_each(coalesce(k.state->'wb', '{}'::jsonb)) w
cross join lateral generate_series(1, 10) as q(n)
where coalesce((w.value->>'done')::boolean, false);

revoke all on public.workbook_results from anon, authenticated;
revoke all on public.workbook_questions from anon, authenticated;
