create table public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('generate', 'render')),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  brief text check (char_length(brief) between 20 and 2000),
  story jsonb check (story is null or jsonb_typeof(story) = 'object'),
  result_story jsonb check (result_story is null or jsonb_typeof(result_story) = 'object'),
  result_path text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'generate' and brief is not null) or (kind = 'render' and story is not null))
);

create index ai_jobs_owner_created_idx on public.ai_jobs (owner_id, created_at desc);
create index ai_jobs_owner_queue_idx on public.ai_jobs (owner_id, created_at) where status = 'queued';

alter table public.ai_jobs enable row level security;
revoke all on public.ai_jobs from anon;
grant select, insert, update, delete on public.ai_jobs to authenticated;

create policy "Owners can read jobs" on public.ai_jobs for select to authenticated
using ((select auth.uid()) = owner_id);

create policy "Owners can create queued jobs" on public.ai_jobs for insert to authenticated
with check ((select auth.uid()) = owner_id and status = 'queued' and result_story is null and result_path is null and error_message is null);

create policy "Owners can update jobs" on public.ai_jobs for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "Owners can delete jobs" on public.ai_jobs for delete to authenticated
using ((select auth.uid()) = owner_id);

create function public.claim_next_ai_job()
returns public.ai_jobs
language plpgsql
security invoker
set search_path = public
as $$
declare claimed public.ai_jobs;
begin
  update public.ai_jobs
  set status = 'running', updated_at = now()
  where id = (
    select id from public.ai_jobs
    where owner_id = (select auth.uid()) and status = 'queued'
    order by created_at
    for update skip locked
    limit 1
  )
  returning * into claimed;
  return claimed;
end;
$$;

revoke all on function public.claim_next_ai_job() from public;
grant execute on function public.claim_next_ai_job() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('renders', 'renders', false, 26214400, array['video/mp4']);

create policy "Owners can read renders" on storage.objects for select to authenticated
using (bucket_id = 'renders' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can upload renders" on storage.objects for insert to authenticated
with check (bucket_id = 'renders' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can delete renders" on storage.objects for delete to authenticated
using (bucket_id = 'renders' and (storage.foldername(name))[1] = (select auth.uid())::text);
