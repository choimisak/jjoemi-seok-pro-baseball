create table if not exists public.game_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  team_name text not null default '쬐mi 석',
  runs integer not null check (runs >= 0),
  created_at timestamptz not null default now()
);

alter table public.game_results enable row level security;

create policy "Players can read their own game results"
  on public.game_results
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Players can save their own game results"
  on public.game_results
  for insert
  to authenticated
  with check (auth.uid() = user_id);
