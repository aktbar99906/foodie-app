-- Eat&Meet: first database schema.
-- How to use: Supabase dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to run once on a new, empty project.
--
-- Every table has Row Level Security (RLS) on. The app only has the public "anon" key,
-- so these policies are what keep one user from changing another user's data.

-- ---------------------------------------------------------------- profiles
-- One row per account. Created automatically when someone registers (trigger below).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  surname text not null default '',
  handle text not null unique,
  city text not null default '',
  bio text not null default '',
  color text not null default '#D2402B',
  survey jsonb not null default '{}'::jsonb, -- taste survey answers (question id -> answer)
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles are visible to signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "you can edit your own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Make a profile from the name and surname given at registration.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-zA-Z0-9._]', '', 'g'));
  palette text[] := array['#C2410C', '#0E7490', '#9F1239', '#4D7C0F', '#6D28D9', '#B45309', '#0F766E', '#BE185D'];
begin
  if base = '' then base := 'foodie'; end if;
  insert into public.profiles (id, name, surname, handle, color)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'surname', ''),
    base || '.' || substr(replace(new.id::text, '-', ''), 1, 4),
    palette[1 + floor(random() * array_length(palette, 1))::int]
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- places
-- Restaurants and cafes. Ids: "g:<Google place id>" for places from Google Maps.
create table public.places (
  id text primary key,
  name text not null,
  area text not null default '',
  cuisine text not null default '',
  country text not null default '',
  latitude double precision not null,
  longitude double precision not null,
  google_place_id text,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.places enable row level security;
create policy "places are visible to signed-in users" on public.places
  for select to authenticated using (true);
create policy "signed-in users can add places" on public.places
  for insert to authenticated with check (created_by = auth.uid());

-- ---------------------------------------------------------------- ratings
create table public.ratings (
  id text primary key default gen_random_uuid()::text,
  place_id text not null references public.places (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  score smallint not null check (score between 1 and 10),
  review text not null default '' check (length(review) <= 2000),
  details jsonb, -- location, value, playground, parking, priceLevel, vegan, glutenFree
  created_at timestamptz not null default now(),
  unique (user_id, place_id) -- one rating per person per place; rating again replaces it
);
alter table public.ratings enable row level security;
create policy "ratings are visible to signed-in users" on public.ratings
  for select to authenticated using (true);
create policy "you add your own ratings" on public.ratings
  for insert to authenticated with check (user_id = auth.uid());
create policy "you change your own ratings" on public.ratings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "you delete your own ratings" on public.ratings
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- follows
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
alter table public.follows enable row level security;
create policy "follows are visible to signed-in users" on public.follows
  for select to authenticated using (true);
create policy "you follow" on public.follows
  for insert to authenticated with check (follower_id = auth.uid());
create policy "you unfollow" on public.follows
  for delete to authenticated using (follower_id = auth.uid());

-- ---------------------------------------------------------------- friends
-- A request is a row with status 'pending'. The other person accepts it (status 'accepted').
-- Either person can delete the row: cancel, decline or unfriend.
create table public.friendships (
  requester_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
alter table public.friendships enable row level security;
create policy "you see your own friendships" on public.friendships
  for select to authenticated using (auth.uid() in (requester_id, addressee_id));
create policy "you send requests" on public.friendships
  for insert to authenticated with check (requester_id = auth.uid() and status = 'pending');
create policy "you accept requests sent to you" on public.friendships
  for update to authenticated using (addressee_id = auth.uid()) with check (addressee_id = auth.uid());
create policy "either side can remove" on public.friendships
  for delete to authenticated using (auth.uid() in (requester_id, addressee_id));

create function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships
    where status = 'accepted'
      and ((requester_id = a and addressee_id = b) or (requester_id = b and addressee_id = a))
  )
$$;

-- ---------------------------------------------------------------- messages
-- Only friends can write to each other; only the two people in a chat can read it.
create table public.messages (
  id text primary key default gen_random_uuid()::text,
  sender_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (length(text) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index messages_pair on public.messages (sender_id, recipient_id, created_at);
create index messages_recipient on public.messages (recipient_id, created_at);
alter table public.messages enable row level security;
create policy "you read your own chats" on public.messages
  for select to authenticated using (auth.uid() in (sender_id, recipient_id));
create policy "you write to friends" on public.messages
  for insert to authenticated with check (sender_id = auth.uid() and public.are_friends(sender_id, recipient_id));

-- ---------------------------------------------------------------- games
-- Food comparison games. dishes = [{ "name": ..., "color": ..., "photo": <url or null> }]
create table public.games (
  id text primary key default gen_random_uuid()::text,
  title text not null check (length(title) between 1 and 120),
  creator_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  dishes jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.games enable row level security;
create policy "games are visible to signed-in users" on public.games
  for select to authenticated using (true);
create policy "you create games" on public.games
  for insert to authenticated with check (creator_id = auth.uid());
create policy "you edit your games" on public.games
  for update to authenticated using (creator_id = auth.uid()) with check (creator_id = auth.uid());
create policy "you delete your games" on public.games
  for delete to authenticated using (creator_id = auth.uid());

-- How often each dish won, over all players. Game ids are text so the built-in games
-- (g1, g2, ...) that ship inside the app count too. Written only through record_win().
create table public.game_results (
  game_id text not null,
  dish_name text not null,
  wins integer not null default 0,
  primary key (game_id, dish_name)
);
alter table public.game_results enable row level security;
create policy "results are visible to signed-in users" on public.game_results
  for select to authenticated using (true);

create function public.record_win(p_game_id text, p_dish_name text) returns void
language sql security definer set search_path = public as $$
  insert into public.game_results (game_id, dish_name, wins) values (p_game_id, p_dish_name, 1)
  on conflict (game_id, dish_name) do update set wins = game_results.wins + 1
$$;
revoke execute on function public.record_win from public, anon;
grant execute on function public.record_win to authenticated;

-- Your own photo for a dish in any game (only you see it).
create table public.dish_photos (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  game_id text not null,
  dish_name text not null,
  url text not null,
  primary key (user_id, game_id, dish_name)
);
alter table public.dish_photos enable row level security;
create policy "you manage your dish photos" on public.dish_photos
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- routes
create table public.routes (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  creator_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  place_ids text[] not null,
  note text not null default '',
  tips text[],
  created_at timestamptz not null default now()
);
alter table public.routes enable row level security;
create policy "routes are visible to signed-in users" on public.routes
  for select to authenticated using (true);
create policy "you create routes" on public.routes
  for insert to authenticated with check (creator_id = auth.uid());
create policy "you edit your routes" on public.routes
  for update to authenticated using (creator_id = auth.uid()) with check (creator_id = auth.uid());
create policy "you delete your routes" on public.routes
  for delete to authenticated using (creator_id = auth.uid());

create table public.saved_routes (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  route_id text not null, -- text: built-in guide routes live in the app
  primary key (user_id, route_id)
);
alter table public.saved_routes enable row level security;
create policy "you manage your saved routes" on public.saved_routes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- group votes
create table public.votes (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  creator_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  place_ids text[] not null,
  member_ids uuid[] not null, -- everyone invited, the creator included
  closed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.votes enable row level security;
create policy "members see their votes" on public.votes
  for select to authenticated using (auth.uid() = any (member_ids));
create policy "you start votes" on public.votes
  for insert to authenticated with check (creator_id = auth.uid() and auth.uid() = any (member_ids));
create policy "the creator ends the vote" on public.votes
  for update to authenticated using (creator_id = auth.uid()) with check (creator_id = auth.uid());

create function public.is_vote_member(p_vote_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.votes where id = p_vote_id and auth.uid() = any (member_ids))
$$;
create function public.is_vote_open(p_vote_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.votes where id = p_vote_id and not closed)
$$;

create table public.vote_ballots (
  vote_id text not null references public.votes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  place_id text not null,
  primary key (vote_id, user_id)
);
alter table public.vote_ballots enable row level security;
create policy "members see the ballots" on public.vote_ballots
  for select to authenticated using (public.is_vote_member(vote_id));
create policy "members vote while open" on public.vote_ballots
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_vote_member(vote_id) and public.is_vote_open(vote_id));
create policy "members change their vote while open" on public.vote_ballots
  for update to authenticated
  using (user_id = auth.uid() and public.is_vote_open(vote_id))
  with check (user_id = auth.uid() and public.is_vote_open(vote_id));

-- ---------------------------------------------------------------- place photo albums
create table public.place_photos (
  id text primary key default gen_random_uuid()::text,
  place_id text not null,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  url text not null,
  created_at timestamptz not null default now()
);
create index place_photos_place on public.place_photos (place_id, created_at desc);
alter table public.place_photos enable row level security;
create policy "photos are visible to signed-in users" on public.place_photos
  for select to authenticated using (true);
create policy "you add photos" on public.place_photos
  for insert to authenticated with check (user_id = auth.uid());
create policy "you delete your photos" on public.place_photos
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- photo storage
-- One public bucket. Everyone can view; you can only upload into your own folder (<your id>/...).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "upload into your own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete from your own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- live updates
-- New chat messages, friend requests and votes arrive without refreshing.
alter publication supabase_realtime add table public.messages, public.friendships, public.votes, public.vote_ballots;

-- ---------------------------------------------------------------- access for the app
-- Newer Supabase projects do not always open new tables to the app by themselves.
-- RLS above still decides which rows each person can see or change.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
