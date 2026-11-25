-- KampusMart: only admins can see student ID photos
-- Run once in Supabase > SQL Editor (after rls-fixes.sql). Safe to run again.
--
-- Before this, anyone allowed to read the "users" table could also read the
-- student_id_photo column. Now:
--   - everyone keeps the same access to every OTHER column (nothing else changes)
--   - student_id_photo can only be read through km_seller_applications(), which checks for an admin
--   - users can still upload their own photo when applying (updating it is not reading it)
--
-- If you ever add a new column to "users", run this file again so people can read the new column.

-- 1) Take away reading the whole table...
revoke select on public.users from anon, authenticated;

-- 2) ...then give back reading every column except student_id_photo
do $$
declare cols text;
begin
  -- Build a list of every column name in users except student_id_photo, e.g. "id", "name", "email", ...
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'users' and column_name <> 'student_id_photo';
  -- ...and allow reading just those columns
  execute format('grant select (%s) on public.users to anon, authenticated', cols);
end $$;

-- 3) Admins read pending applications (with the photo) through this function
create or replace function public.km_seller_applications()
returns setof public.users
language sql stable security definer set search_path = public
as $$
  select * from public.users
   -- Returns nothing unless the caller is an admin
   where seller_status = 'pending' and public.km_is_admin()
$$;

-- Logged-out visitors can't call it at all; logged-in users can, but only admins get rows back
revoke execute on function public.km_seller_applications() from public, anon;
grant execute on function public.km_seller_applications() to authenticated;

-- 4) Check: this should list every users column EXCEPT student_id_photo
select column_name from information_schema.column_privileges
 where table_schema = 'public' and table_name = 'users'
   and grantee = 'authenticated' and privilege_type = 'SELECT'
 order by column_name;
