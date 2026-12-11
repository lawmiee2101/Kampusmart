-- KampusMart: sellers can report buyers
-- Run once in Supabase > SQL Editor (after security-hardening.sql). Safe to run more than once.
--
-- Reports used to be only about a shop or a product. Now a seller can also report a buyer
-- from their Orders page (for example: a no-show, a fake proof of payment, or a rude buyer).
-- These reports use target_type = 'buyer' and target_id = the buyer's user id.
-- The existing km_guard_reports trigger still applies: anyone logged in can send a report,
-- the reporter is always the logged-in person, and only admins can resolve reports.

-- 1) Remove any old rule that only allowed 'shop' or 'product' in target_type
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public' and rel.relname = 'reports' and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%target_type%'
  loop
    execute format('alter table public.reports drop constraint %I', c.conname);
  end loop;
end $$;

-- 2) If target_type was made as an enum type instead of text, add 'buyer' to it
do $$
declare t text;
begin
  select udt_name into t from information_schema.columns
  where table_schema = 'public' and table_name = 'reports' and column_name = 'target_type' and data_type = 'USER-DEFINED';
  if t is not null then
    execute format('alter type public.%I add value if not exists %L', t, 'buyer');
  end if;
end $$;

-- 3) The new rule: a report is about a shop, a product or a buyer
alter table public.reports
  add constraint reports_target_type_check check (target_type::text in ('shop', 'product', 'buyer'));
