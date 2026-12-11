-- QHeartNet per-user prediction history.
-- Stores the signed-in user's id, anonymous clinical values, the model output and
-- the model version. No names, contact details or patient identifiers.
-- Run in the Supabase SQL editor once per project.

create table if not exists public.predictions (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  inputs        jsonb not null,
  prediction    smallint not null check (prediction in (0, 1)),
  score         real not null check (score >= 0 and score <= 1),
  model_version text not null,
  label         text check (char_length(label) <= 40)  -- optional case label, never a patient name
);

-- For projects created before labels existed.
alter table public.predictions add column if not exists label text check (char_length(label) <= 40);

create index if not exists predictions_user_created_idx
  on public.predictions (user_id, created_at desc);

-- Row Level Security: a signed-in user can read and insert only their own rows.
-- The FastAPI backend uses the server-side service-role key and filters by user_id.
alter table public.predictions enable row level security;

drop policy if exists "Users read own predictions" on public.predictions;
create policy "Users read own predictions" on public.predictions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own predictions" on public.predictions;
create policy "Users insert own predictions" on public.predictions
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own predictions" on public.predictions;
create policy "Users delete own predictions" on public.predictions
  for delete to authenticated using ((select auth.uid()) = user_id);
