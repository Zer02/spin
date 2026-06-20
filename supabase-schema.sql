-- =====================================================
-- SPIN — Supabase Schema v2
-- Run in Supabase → SQL Editor
-- =====================================================

create extension if not exists "uuid-ossp";
create extension if not exists "postgis"; -- for geo queries (enable in Supabase dashboard first)

-- ── Profiles ─────────────────────────────────────────
create table public.profiles (
  id           uuid references auth.users(id) on delete cascade primary key,
  username     text unique not null,
  display_name text,
  avatar_url   text,
  created_at   timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Profiles are public" on profiles for select using (true);
create policy "Users update own profile" on profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ── Venues ───────────────────────────────────────────
-- Courts, parks, clubs — the physical places leagues are played
create table public.venues (
  id           uuid default uuid_generate_v4() primary key,
  name         text not null,
  type         text default 'public'
               check (type in ('public', 'club', 'park', 'indoor', 'other')),
  address      text,
  city         text,
  country      text default 'US',
  lat          numeric(10, 7),
  lng          numeric(10, 7),
  courts       int default 1,          -- number of courts
  surface      text default 'hard'
               check (surface in ('hard', 'clay', 'grass', 'carpet', 'other')),
  osm_id       text,                   -- OpenStreetMap ID if imported
  created_by   uuid references public.profiles(id),
  verified     boolean default false,  -- admin-verified venues
  created_at   timestamptz default now()
);

alter table public.venues enable row level security;
create policy "Venues are public" on venues for select using (true);
create policy "Authenticated users can add venues" on venues for insert with check (auth.uid() = created_by);
create policy "Creators can update their venue" on venues for update using (auth.uid() = created_by);


-- ── Leagues ──────────────────────────────────────────
create table public.leagues (
  id           uuid default uuid_generate_v4() primary key,
  owner_id     uuid references public.profiles(id) on delete cascade not null,
  venue_id     uuid references public.venues(id) on delete set null,
  name         text not null,
  slug         text unique not null,
  description  text,
  is_public    boolean default true,
  season       int default 1,
  created_at   timestamptz default now()
);

alter table public.leagues enable row level security;
create policy "Public leagues viewable by all" on leagues for select using (is_public = true);
create policy "Owners manage their league" on leagues for all using (auth.uid() = owner_id);


-- ── League Members ───────────────────────────────────
create table public.league_members (
  id            uuid default uuid_generate_v4() primary key,
  league_id     uuid references public.leagues(id) on delete cascade not null,
  profile_id    uuid references public.profiles(id) on delete cascade not null,
  rating        numeric default 1500,
  uncertainty   numeric default 350,
  season_wins   int default 0,
  season_losses int default 0,
  career_wins   int default 0,
  career_losses int default 0,
  joined_at     timestamptz default now(),
  unique (league_id, profile_id)
);

alter table public.league_members enable row level security;
create policy "Members visible to all" on league_members for select using (true);
create policy "Users can join leagues" on league_members for insert with check (auth.uid() = profile_id);
create policy "Users can leave leagues" on league_members for delete using (auth.uid() = profile_id);
create policy "League owner manages members" on league_members for all using (
  exists (select 1 from leagues where leagues.id = league_id and leagues.owner_id = auth.uid())
);


-- ── Matches ──────────────────────────────────────────
create table public.matches (
  id               uuid default uuid_generate_v4() primary key,
  league_id        uuid references public.leagues(id) on delete cascade not null,
  season           int not null,
  challenger_id    uuid references public.profiles(id) not null,
  opponent_id      uuid references public.profiles(id) not null,
  winner_id        uuid references public.profiles(id),
  challenger_score int,
  opponent_score   int,
  status           text default 'pending'
                   check (status in ('pending','accepted','completed','declined','disputed')),
  quality          numeric,
  challenger_delta numeric,
  opponent_delta   numeric,
  notes            text,
  created_at       timestamptz default now(),
  completed_at     timestamptz
);

alter table public.matches enable row level security;
create policy "Matches visible to all" on matches for select using (true);
create policy "Players create challenges" on matches for insert with check (auth.uid() = challenger_id);
create policy "Participants update match" on matches for update using (
  auth.uid() = challenger_id or auth.uid() = opponent_id
);


-- ── Elo History ──────────────────────────────────────
create table public.elo_history (
  id          uuid default uuid_generate_v4() primary key,
  league_id   uuid references public.leagues(id) on delete cascade not null,
  profile_id  uuid references public.profiles(id) not null,
  season      int not null,
  rating      numeric not null,
  match_id    uuid references public.matches(id),
  recorded_at timestamptz default now()
);

alter table public.elo_history enable row level security;
create policy "Elo history is public" on elo_history for select using (true);


-- ── Events (Invitationals) ───────────────────────────
create table public.events (
  id           uuid default uuid_generate_v4() primary key,
  league_id    uuid references public.leagues(id) on delete cascade not null,
  venue_id     uuid references public.venues(id) on delete set null,
  name         text not null,
  description  text,
  season       int not null,
  mmr_floor    numeric default 0,     -- minimum MMR to be invited
  max_players  int default 8,
  status       text default 'upcoming'
               check (status in ('upcoming','active','completed')),
  starts_at    timestamptz,
  created_at   timestamptz default now()
);

alter table public.events enable row level security;
create policy "Events are public" on events for select using (true);
create policy "League owners manage events" on events for all using (
  exists (select 1 from leagues where leagues.id = league_id and leagues.owner_id = auth.uid())
);


-- ── Views ────────────────────────────────────────────
create or replace view public.leaderboard as
  select
    lm.league_id,
    lm.profile_id,
    p.username,
    p.display_name,
    p.avatar_url,
    lm.rating,
    lm.uncertainty,
    lm.season_wins,
    lm.season_losses,
    lm.career_wins,
    lm.career_losses,
    l.name        as league_name,
    l.slug        as league_slug,
    l.season      as current_season,
    v.name        as venue_name,
    v.city        as venue_city,
    v.lat         as venue_lat,
    v.lng         as venue_lng
  from league_members lm
  join profiles p on p.id = lm.profile_id
  join leagues l  on l.id = lm.league_id
  left join venues v on v.id = l.venue_id
  order by lm.rating desc;
