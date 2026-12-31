-- ============================================================================
-- Sanctuary Live: Real-Time Interactive Church Event & Contest App
-- Supabase PostgreSQL Schema, Indexes, Realtime, RLS, and RPC Functions
-- ============================================================================

-- 1. EVENTS
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  current_mode text not null default 'lobby'
    check (current_mode in ('lobby', 'quiz', 'poll', 'wall', 'blessing', 'results')),
  current_item_id uuid null,
  round_state text not null default 'waiting'
    check (round_state in ('waiting', 'active', 'revealed')),
  round_started_at timestamptz null,
  submissions_locked boolean not null default false,
  teams jsonb not null default '["Left Wing", "Right Wing", "Youth", "Family"]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_code on public.events (code);

-- Private host PIN hashes kept separate so public SELECT on events never exposes PINs
create table if not exists public.event_secrets (
  event_id uuid primary key references public.events(id) on delete cascade,
  pin_hash text not null,
  created_at timestamptz not null default now()
);

-- 2. PARTICIPANTS
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  team text null,
  score integer not null default 0,
  streak integer not null default 0,
  assigned_blessing_id uuid null,
  joined_at timestamptz not null default now()
);

create index if not exists idx_participants_event_score
  on public.participants (event_id, score desc, joined_at asc);

-- 3. QUESTIONS (used for both 'quiz' and 'poll')
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  type text not null check (type in ('quiz', 'poll')),
  prompt text not null,
  prompt_ml text null,
  image_url text null,
  options jsonb not null default '[]'::jsonb,
  options_ml jsonb null,
  correct_index integer null,
  timer_sec integer not null default 20 check (timer_sec > 0),
  points integer not null default 1000 check (points >= 100),
  sort_order integer not null default 0,
  reveal_note text null,
  reveal_note_ml text null,
  created_at timestamptz not null default now()
);

alter table public.questions add column if not exists prompt_ml text null;
alter table public.questions add column if not exists options_ml jsonb null;
alter table public.questions add column if not exists reveal_note text null;
alter table public.questions add column if not exists reveal_note_ml text null;

create index if not exists idx_questions_event_order
  on public.questions (event_id, sort_order asc, created_at asc);

-- 4. RESPONSES
create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  choice_index integer not null,
  response_ms integer not null default 0,
  is_correct boolean null,
  points_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  constraint uq_responses_question_participant unique (question_id, participant_id)
);

create index if not exists idx_responses_question
  on public.responses (question_id, is_correct, points_awarded desc);
create index if not exists idx_responses_event
  on public.responses (event_id);

-- 5. SUBMISSIONS (Gratitude / Prayer Wall & Blessing Match)
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  participant_id uuid null references public.participants(id) on delete set null,
  type text not null check (type in ('gratitude', 'prayer', 'blessing')),
  author_name text null,
  content text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_submissions_event_type_approved
  on public.submissions (event_id, type, approved, created_at desc);

-- ============================================================================
-- REALTIME CONFIGURATION
-- ============================================================================
alter table public.events replica identity full;
alter table public.participants replica identity full;
alter table public.responses replica identity full;
alter table public.submissions replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events'
  ) then
    alter publication supabase_realtime add table public.events;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'participants'
  ) then
    alter publication supabase_realtime add table public.participants;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'responses'
  ) then
    alter publication supabase_realtime add table public.responses;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'submissions'
  ) then
    alter publication supabase_realtime add table public.submissions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'questions'
  ) then
    alter publication supabase_realtime add table public.questions;
  end if;
end $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - Non-recursive, Safe Public Participation
-- ============================================================================
alter table public.events enable row level security;
alter table public.event_secrets enable row level security;
alter table public.participants enable row level security;
alter table public.questions enable row level security;
alter table public.responses enable row level security;
alter table public.submissions enable row level security;

-- Events: public read-only; authenticated hosts can also manage directly
drop policy if exists "events_public_read" on public.events;
create policy "events_public_read"
  on public.events for select
  to anon, authenticated
  using (true);

drop policy if exists "events_auth_write" on public.events;
create policy "events_auth_write"
  on public.events for all
  to authenticated
  using (true)
  with check (true);

-- Event secrets: locked down completely (only SECURITY DEFINER RPCs access)
drop policy if exists "event_secrets_no_direct_access" on public.event_secrets;
create policy "event_secrets_no_direct_access"
  on public.event_secrets for select
  to authenticated
  using (false);

-- Participants: public can join (insert) and read event roster/leaderboard
drop policy if exists "participants_public_read" on public.participants;
create policy "participants_public_read"
  on public.participants for select
  to anon, authenticated
  using (true);

drop policy if exists "participants_public_insert" on public.participants;
create policy "participants_public_insert"
  on public.participants for insert
  to anon, authenticated
  with check (char_length(trim(name)) between 1 and 80);

-- Questions: public read for active prompts/options; authenticated write
drop policy if exists "questions_public_read" on public.questions;
create policy "questions_public_read"
  on public.questions for select
  to anon, authenticated
  using (true);

drop policy if exists "questions_auth_write" on public.questions;
create policy "questions_auth_write"
  on public.questions for all
  to authenticated
  using (true)
  with check (true);

-- Responses: public read (for poll results & post-timeout winners), insert once, never overwrite
drop policy if exists "responses_public_read" on public.responses;
create policy "responses_public_read"
  on public.responses for select
  to anon, authenticated
  using (true);

drop policy if exists "responses_insert_once_unlocked" on public.responses;
create policy "responses_insert_once_unlocked"
  on public.responses for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.events e
      where e.id = responses.event_id
        and e.submissions_locked = false
        and e.round_state = 'active'
    )
  );

-- Submissions: public can insert when unlocked; public can only read approved submissions
drop policy if exists "submissions_public_read_approved" on public.submissions;
create policy "submissions_public_read_approved"
  on public.submissions for select
  to anon, authenticated
  using (approved = true);

drop policy if exists "submissions_public_insert" on public.submissions;
create policy "submissions_public_insert"
  on public.submissions for insert
  to anon, authenticated
  with check (
    char_length(trim(content)) between 1 and 500
    and exists (
      select 1 from public.events e
      where e.id = submissions.event_id
        and e.submissions_locked = false
    )
  );

-- ============================================================================
-- HELPER & RPC FUNCTIONS
-- ============================================================================

create or replace function public.hash_pin(p_pin text)
returns text
language sql
immutable
as $$
  select encode(sha256(convert_to(coalesce(p_pin, ''), 'UTF8')), 'hex');
$$;

create or replace function public.assert_host_pin(p_event_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash
  from public.event_secrets
  where event_id = p_event_id;

  if v_hash is null or v_hash <> public.hash_pin(p_pin) then
    raise exception 'Invalid host PIN';
  end if;
end;
$$;

-- Verify host PIN (returns boolean)
create or replace function public.verify_host_pin(p_event_id uuid, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash
  from public.event_secrets
  where event_id = p_event_id;

  return v_hash is not null and v_hash = public.hash_pin(p_pin);
end;
$$;

-- Create a new event with a protected host PIN
create or replace function public.host_create_event(
  p_title text,
  p_code text,
  p_pin text,
  p_teams jsonb default '["Left Wing", "Right Wing", "Youth", "Family"]'::jsonb
)
returns public.events
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events;
  v_clean_code text;
begin
  v_clean_code := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if char_length(v_clean_code) < 4 or char_length(v_clean_code) > 6 then
    raise exception 'Room code must be 4 to 6 alphanumeric characters';
  end if;

  if char_length(trim(coalesce(p_pin, ''))) < 4 then
    raise exception 'Host PIN must be at least 4 characters';
  end if;

  insert into public.events (title, code, teams)
  values (trim(p_title), v_clean_code, coalesce(p_teams, '["Left Wing", "Right Wing", "Youth", "Family"]'::jsonb))
  returning * into v_event;

  insert into public.event_secrets (event_id, pin_hash)
  values (v_event.id, public.hash_pin(p_pin));

  return v_event;
end;
$$;

-- Update event mode / round / lock state
create or replace function public.host_update_event(
  p_event_id uuid,
  p_pin text,
  p_current_mode text default null,
  p_current_item_id uuid default null,
  p_round_state text default null,
  p_round_started_at timestamptz default null,
  p_submissions_locked boolean default null,
  p_title text default null,
  p_teams jsonb default null,
  p_clear_item boolean default false,
  p_clear_started_at boolean default false
)
returns public.events
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events;
begin
  perform public.assert_host_pin(p_event_id, p_pin);

  update public.events
  set
    current_mode = coalesce(p_current_mode, current_mode),
    current_item_id = case when p_clear_item then null else coalesce(p_current_item_id, current_item_id) end,
    round_state = coalesce(p_round_state, round_state),
    round_started_at = case when p_clear_started_at then null else coalesce(p_round_started_at, round_started_at) end,
    submissions_locked = coalesce(p_submissions_locked, submissions_locked),
    title = coalesce(p_title, title),
    teams = coalesce(p_teams, teams)
  where id = p_event_id
  returning * into v_event;

  return v_event;
end;
$$;

-- Upsert question or poll
create or replace function public.host_upsert_question(
  p_event_id uuid,
  p_pin text,
  p_id uuid default null,
  p_type text default 'quiz',
  p_prompt text default '',
  p_image_url text default null,
  p_options jsonb default '[]'::jsonb,
  p_correct_index integer default 0,
  p_timer_sec integer default 20,
  p_points integer default 1000,
  p_sort_order integer default 0
)
returns public.questions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_q public.questions;
begin
  perform public.assert_host_pin(p_event_id, p_pin);

  if p_id is null then
    insert into public.questions (
      event_id, type, prompt, image_url, options, correct_index, timer_sec, points, sort_order
    )
    values (
      p_event_id,
      p_type,
      trim(p_prompt),
      nullif(trim(coalesce(p_image_url, '')), ''),
      p_options,
      case when p_type = 'poll' then null else p_correct_index end,
      greatest(5, coalesce(p_timer_sec, 20)),
      greatest(100, coalesce(p_points, 1000)),
      coalesce(p_sort_order, 0)
    )
    returning * into v_q;
  else
    update public.questions
    set
      type = p_type,
      prompt = trim(p_prompt),
      image_url = nullif(trim(coalesce(p_image_url, '')), ''),
      options = p_options,
      correct_index = case when p_type = 'poll' then null else p_correct_index end,
      timer_sec = greatest(5, coalesce(p_timer_sec, 20)),
      points = greatest(100, coalesce(p_points, 1000)),
      sort_order = coalesce(p_sort_order, 0)
    where id = p_id and event_id = p_event_id
    returning * into v_q;
  end if;

  return v_q;
end;
$$;

-- Delete question or poll
create or replace function public.host_delete_question(
  p_event_id uuid,
  p_pin text,
  p_question_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_host_pin(p_event_id, p_pin);
  delete from public.questions where id = p_question_id and event_id = p_event_id;
end;
$$;

-- Reorder questions/polls
create or replace function public.host_reorder_questions(
  p_event_id uuid,
  p_pin text,
  p_ordered_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_idx integer := 0;
  v_qid uuid;
begin
  perform public.assert_host_pin(p_event_id, p_pin);
  foreach v_qid in array p_ordered_ids loop
    update public.questions
    set sort_order = v_idx
    where id = v_qid and event_id = p_event_id;
    v_idx := v_idx + 1;
  end loop;
end;
$$;

-- List all submissions (including unapproved) for host moderation queue
create or replace function public.host_list_submissions(
  p_event_id uuid,
  p_pin text
)
returns setof public.submissions
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_host_pin(p_event_id, p_pin);
  return query
    select *
    from public.submissions
    where event_id = p_event_id
    order by approved asc, created_at desc;
end;
$$;

-- Approve or hide a submission
create or replace function public.host_moderate_submission(
  p_event_id uuid,
  p_pin text,
  p_submission_id uuid,
  p_approved boolean
)
returns public.submissions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
begin
  perform public.assert_host_pin(p_event_id, p_pin);

  update public.submissions
  set approved = p_approved
  where id = p_submission_id and event_id = p_event_id
  returning * into v_sub;

  return v_sub;
end;
$$;

-- Delete a submission
create or replace function public.host_delete_submission(
  p_event_id uuid,
  p_pin text,
  p_submission_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_host_pin(p_event_id, p_pin);
  delete from public.submissions where id = p_submission_id and event_id = p_event_id;
end;
$$;

-- Host insert approved sample submission (used by Demo Seeder)
create or replace function public.host_insert_submission(
  p_event_id uuid,
  p_pin text,
  p_type text,
  p_author_name text,
  p_content text,
  p_approved boolean default true
)
returns public.submissions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
begin
  perform public.assert_host_pin(p_event_id, p_pin);
  insert into public.submissions (event_id, type, author_name, content, approved)
  values (p_event_id, p_type, p_author_name, p_content, p_approved)
  returning * into v_sub;
  return v_sub;
end;
$$;

-- Atomic response submission & speed-weighted quiz scoring
create or replace function public.submit_response(
  p_event_id uuid,
  p_question_id uuid,
  p_participant_id uuid,
  p_choice_index integer,
  p_response_ms integer
)
returns public.responses
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events;
  v_question public.questions;
  v_participant public.participants;
  v_existing public.responses;
  v_is_correct boolean := null;
  v_points integer := 0;
  v_new_streak integer := 0;
  v_streak_bonus integer := 0;
  v_base_points integer := 1000;
  v_clamped_ms numeric;
  v_timer_ms numeric;
  v_ratio numeric;
  v_resp public.responses;
begin
  select * into v_event from public.events where id = p_event_id;
  if v_event.id is null then
    raise exception 'Event not found';
  end if;

  if v_event.submissions_locked then
    raise exception 'Submissions are currently locked';
  end if;

  if v_event.round_state <> 'active' then
    raise exception 'Round is not active';
  end if;

  select * into v_question from public.questions where id = p_question_id and event_id = p_event_id;
  if v_question.id is null then
    raise exception 'Question not found';
  end if;

  select * into v_participant from public.participants where id = p_participant_id and event_id = p_event_id;
  if v_participant.id is null then
    raise exception 'Participant not found';
  end if;

  select * into v_existing from public.responses
  where question_id = p_question_id and participant_id = p_participant_id;
  if v_existing.id is not null then
    return v_existing;
  end if;

  if v_question.type = 'quiz' then
    v_is_correct := (p_choice_index = v_question.correct_index);
    if v_is_correct then
      v_base_points := coalesce(v_question.points, 1000);
      v_timer_ms := greatest(1000, coalesce(v_question.timer_sec, 20) * 1000);
      v_clamped_ms := least(greatest(coalesce(p_response_ms, 0), 0), v_timer_ms);
      v_ratio := v_clamped_ms / v_timer_ms;
      v_points := greatest(
        round(v_base_points * 0.5)::integer,
        round(v_base_points * (1.0 - v_ratio * 0.5))::integer
      );
      v_new_streak := coalesce(v_participant.streak, 0) + 1;
      v_streak_bonus := least(greatest(v_new_streak - 1, 0), 5) * 50;
      v_points := v_points + v_streak_bonus;

      update public.participants
      set score = score + v_points,
          streak = v_new_streak
      where id = p_participant_id;
    else
      v_points := 0;
      update public.participants
      set streak = 0
      where id = p_participant_id;
    end if;
  end if;

  insert into public.responses (
    event_id, question_id, participant_id, choice_index, response_ms, is_correct, points_awarded
  )
  values (
    p_event_id, p_question_id, p_participant_id, p_choice_index, greatest(0, coalesce(p_response_ms, 0)), v_is_correct, v_points
  )
  returning * into v_resp;

  return v_resp;
end;
$$;

-- Random derangement pairing for Blessing Match
-- Assigns each participant an approved blessing that is NOT their own whenever possible.
create or replace function public.distribute_blessings(event_uuid uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_participants uuid[];
  v_blessing_ids uuid[];
  v_blessing_authors uuid[];
  v_n integer;
  v_m integer;
  v_assigned_count integer := 0;
  v_i integer;
  v_j integer;
  v_tmp_id uuid;
  v_tmp_author uuid;
  v_pool_ids uuid[];
  v_pool_authors uuid[];
  v_chosen_id uuid;
begin
  select array_agg(id order by random())
  into v_participants
  from public.participants
  where event_id = event_uuid;

  if v_participants is null or array_length(v_participants, 1) is null then
    return 0;
  end if;

  select array_agg(id order by ord), array_agg(participant_id order by ord)
  into v_blessing_ids, v_blessing_authors
  from (
    select id, participant_id, random() as ord
    from public.submissions
    where event_id = event_uuid
      and type = 'blessing'
      and approved = true
  ) sub;

  if v_blessing_ids is null or array_length(v_blessing_ids, 1) is null then
    raise exception 'No approved blessings available to distribute';
  end if;

  v_n := array_length(v_participants, 1);
  v_m := array_length(v_blessing_ids, 1);

  -- Build a shuffled pool covering at least v_n items
  v_pool_ids := array[]::uuid[];
  v_pool_authors := array[]::uuid[];
  while coalesce(array_length(v_pool_ids, 1), 0) < v_n loop
    v_pool_ids := v_pool_ids || v_blessing_ids;
    v_pool_authors := v_pool_authors || v_blessing_authors;
  end loop;

  -- Fix any self-assignments via derangement swap
  for v_i in 1..v_n loop
    if v_pool_authors[v_i] is not distinct from v_participants[v_i] then
      for v_j in 1..coalesce(array_length(v_pool_ids, 1), 0) loop
        if v_j <> v_i
           and (v_pool_authors[v_j] is distinct from v_participants[v_i])
           and (v_j > v_n or v_pool_authors[v_i] is distinct from v_participants[v_j]) then
          v_tmp_id := v_pool_ids[v_i];
          v_tmp_author := v_pool_authors[v_i];
          v_pool_ids[v_i] := v_pool_ids[v_j];
          v_pool_authors[v_i] := v_pool_authors[v_j];
          v_pool_ids[v_j] := v_tmp_id;
          v_pool_authors[v_j] := v_tmp_author;
          exit;
        end if;
      end loop;
    end if;

    v_chosen_id := v_pool_ids[v_i];

    -- Final fallback check if a distinct-author blessing exists in approved pool
    if v_pool_authors[v_i] is not distinct from v_participants[v_i] and v_m > 1 then
      select id into v_chosen_id
      from public.submissions
      where event_id = event_uuid
        and type = 'blessing'
        and approved = true
        and participant_id is distinct from v_participants[v_i]
      order by random()
      limit 1;
      v_chosen_id := coalesce(v_chosen_id, v_pool_ids[v_i]);
    end if;

    update public.participants
    set assigned_blessing_id = v_chosen_id
    where id = v_participants[v_i];

    v_assigned_count := v_assigned_count + 1;
  end loop;

  return v_assigned_count;
end;
$$;

-- Reset quiz responses, clear all participants, and return event to lobby
create or replace function public.host_reset_quiz(
  p_event_id uuid,
  p_pin text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_host_pin(p_event_id, p_pin);
  delete from public.responses where event_id = p_event_id;
  delete from public.participants where event_id = p_event_id;
  update public.events
  set current_mode = 'lobby',
      round_state = 'waiting',
      round_started_at = null,
      submissions_locked = false
  where id = p_event_id;
end;
$$;

-- Grant table-level privileges (RLS policies still enforce row-level access)
grant usage on schema public to anon, authenticated;
grant select on public.events, public.questions, public.responses, public.submissions to anon, authenticated;
grant select, insert on public.participants to anon, authenticated;
grant insert on public.responses, public.submissions to anon, authenticated;
grant all on public.events, public.questions, public.participants, public.responses, public.submissions to authenticated;

-- Grant execute permissions to anon & authenticated clients
grant execute on function public.verify_host_pin(uuid, text) to anon, authenticated;
grant execute on function public.host_create_event(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.host_update_event(uuid, text, text, uuid, text, timestamptz, boolean, text, jsonb, boolean, boolean) to anon, authenticated;
grant execute on function public.host_upsert_question(uuid, text, uuid, text, text, text, jsonb, integer, integer, integer, integer) to anon, authenticated;
grant execute on function public.host_delete_question(uuid, text, uuid) to anon, authenticated;
grant execute on function public.host_reorder_questions(uuid, text, uuid[]) to anon, authenticated;
grant execute on function public.host_list_submissions(uuid, text) to anon, authenticated;
grant execute on function public.host_moderate_submission(uuid, text, uuid, boolean) to anon, authenticated;
grant execute on function public.host_delete_submission(uuid, text, uuid) to anon, authenticated;
grant execute on function public.host_insert_submission(uuid, text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.submit_response(uuid, uuid, uuid, integer, integer) to anon, authenticated;
grant execute on function public.distribute_blessings(uuid) to anon, authenticated;
grant execute on function public.host_reset_quiz(uuid, text) to anon, authenticated;
