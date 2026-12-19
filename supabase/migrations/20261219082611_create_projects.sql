create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  story jsonb not null check (jsonb_typeof(story) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_owner_updated_idx on public.projects (owner_id, updated_at desc);

alter table public.projects enable row level security;

revoke all on public.projects from anon;
grant select, insert, update, delete on public.projects to authenticated;

create policy "Owners can read projects"
on public.projects for select to authenticated
using ((select auth.uid()) = owner_id);

create policy "Owners can create projects"
on public.projects for insert to authenticated
with check ((select auth.uid()) = owner_id);

create policy "Owners can update projects"
on public.projects for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "Owners can delete projects"
on public.projects for delete to authenticated
using ((select auth.uid()) = owner_id);
