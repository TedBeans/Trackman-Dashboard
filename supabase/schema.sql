-- TrackMan dashboard: per-user data. Run once in the Supabase SQL editor.
create table if not exists public.day_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  gym_skipped boolean not null default false,
  sim_skipped boolean not null default false,
  primary key (user_id, date)
);
create table if not exists public.plan_edits (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  edit jsonb not null,
  primary key (user_id, date)
);
create table if not exists public.shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  enabled boolean not null default false,
  display_name text
);

alter table public.day_log enable row level security;
alter table public.plan_edits enable row level security;
alter table public.shares enable row level security;

create policy "own day_log" on public.day_log for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own plan_edits" on public.plan_edits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own share" on public.shares for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Read-only view for friends: anyone with the link can read the check-in calendar, nothing else.
create or replace function public.shared_progress(t text) returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'name', s.display_name,
    'log', coalesce((select json_agg(json_build_object('date', d.date, 'gym', d.gym_skipped, 'sim', d.sim_skipped) order by d.date)
                     from public.day_log d where d.user_id = s.user_id), '[]'::json)
  )
  from public.shares s where s.token = t and s.enabled
$$;
grant execute on function public.shared_progress(text) to anon, authenticated;
