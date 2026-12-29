-- ============================================================================
-- Supabase Postgres Schema for Realtime Chess Boards, Online Games & Simuls
-- Scope: Ephemeral/live realtime state ONLY. Payload CMS + MongoDB remains
-- the system of record for users, courses, fees, attendance, and archives.
-- Run this once in Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Live Classrooms
create table if not exists public.live_classrooms (
  classroom_id text primary key,
  coach_id text not null,
  fen text not null,
  arrows jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Live Online Games (public match state only; safe for Realtime postgres_changes)
create table if not exists public.live_online_games (
  room_id text primary key,
  host_color text not null check (host_color in ('white', 'black')),
  time_control text not null,
  initial_time_seconds integer not null default 600,
  increment_seconds integer not null default 0,
  white_player text,
  black_player text,
  white_name text not null default 'White Player',
  black_name text not null default 'Waiting for opponent...',
  fen text not null,
  pgn text not null default '',
  turn text not null default 'white' check (turn in ('white', 'black')),
  status text not null default 'waiting',
  winner text,
  white_time_remaining double precision not null default 600,
  black_time_remaining double precision not null default 600,
  since_ms bigint,
  draw_offer text,
  host_id text,
  challenger_id text,
  host_sdp text,
  challenger_sdp text,
  host_target text,
  challenger_target text,
  updated_at timestamptz not null default now()
);

-- 3. Live Online Game Auth & Seat Secrets (server-only via service_role; never readable by anon)
create table if not exists public.live_online_game_auth (
  room_id text primary key references public.live_online_games(room_id) on delete cascade,
  host_key text,
  challenger_key text,
  host_guest text,
  challenger_guest text,
  host_grace_used boolean not null default false,
  challenger_grace_used boolean not null default false,
  event_id text,
  updated_at timestamptz not null default now()
);

-- 4. Live Simultaneous Exhibition Boards
create table if not exists public.live_simul_boards (
  simul_id text not null,
  board_key text not null,
  host_id text not null,
  host_name text not null,
  minutes integer not null default 0,
  opponent_id text,
  opponent_name text,
  fen text not null,
  pgn text not null default '',
  turn text not null default 'white' check (turn in ('white', 'black')),
  started_at bigint,
  white_ms integer not null default 0,
  black_ms integer not null default 0,
  result text,
  updated_at timestamptz not null default now(),
  primary key (simul_id, board_key)
);

create index if not exists idx_live_simul_boards_simul on public.live_simul_boards (simul_id);
create index if not exists idx_live_online_games_updated on public.live_online_games (updated_at);
create index if not exists idx_live_classrooms_updated on public.live_classrooms (updated_at);

-- 5. Row Level Security (server writes via SUPABASE_SERVICE_ROLE_KEY only)
alter table public.live_classrooms enable row level security;
alter table public.live_online_games enable row level security;
alter table public.live_online_game_auth enable row level security;
alter table public.live_simul_boards enable row level security;

-- Read-only policies for Realtime postgres_changes subscriptions (no anon writes allowed).
-- live_online_game_auth intentionally has NO anon policy (server-only).
drop policy if exists "live_classrooms_anon_select" on public.live_classrooms;
create policy "live_classrooms_anon_select"
  on public.live_classrooms for select
  to anon, authenticated
  using (true);

drop policy if exists "live_online_games_anon_select" on public.live_online_games;
create policy "live_online_games_anon_select"
  on public.live_online_games for select
  to anon, authenticated
  using (true);

drop policy if exists "live_simul_boards_anon_select" on public.live_simul_boards;
create policy "live_simul_boards_anon_select"
  on public.live_simul_boards for select
  to anon, authenticated
  using (true);

-- 6. Publish live state tables to Supabase Realtime postgres_changes
alter table public.live_classrooms replica identity full;
alter table public.live_online_games replica identity full;
alter table public.live_simul_boards replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_classrooms'
  ) then
    alter publication supabase_realtime add table public.live_classrooms;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_online_games'
  ) then
    alter publication supabase_realtime add table public.live_online_games;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_simul_boards'
  ) then
    alter publication supabase_realtime add table public.live_simul_boards;
  end if;
end $$;
