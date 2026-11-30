-- Quizcade Student Results performance index
-- Run in Supabase SQL Editor after the quiz_attempts table has been created.
-- Safe to run more than once.
create index if not exists quiz_attempts_owner_page_idx
  on public.quiz_attempts (user_id, finished_at desc, id desc);
