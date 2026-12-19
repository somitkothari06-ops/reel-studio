alter table public.ai_jobs
add column provider text not null default 'codex'
check (provider in ('codex', 'claude'));
