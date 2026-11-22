-- Resolved reports drop off the admin Reports page 30 days after they're resolved.
-- This adds the "resolved_at" date the website uses for that. Nothing gets deleted.
-- Safe to run more than once.

alter table public.reports add column if not exists resolved_at timestamptz;

-- Reports that were already resolved before this: start their 30 days from now
update public.reports set resolved_at = now() where status = 'resolved' and resolved_at is null;
