-- REMOVE THE OLD SUGGESTIONS & COMPLAINTS PAGE FROM THE DATABASE (optional, run once in Supabase's SQL Editor).
-- The website no longer uses it. This DELETES every suggestion and complaint that was saved, for good:
-- export or copy anything you want to keep first. Running it again does nothing.
-- Run the current supabase/schema.sql FIRST (its nightly clean-up no longer touches this table), then this file.

do $$
begin
  if exists (select 1 from pg_publication_tables
             where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'feedback') then
    alter publication supabase_realtime drop table public.feedback;
  end if;
end;
$$;

drop table if exists public.feedback;                    -- its policies, indexes and trigger go with it
drop function if exists public.check_feedback_limits();
delete from public.site_settings where key = 'feedback_page';
