-- REMOVE TEST DATA: deletes every review added by supabase/test-data.sql, and only those (they all carry its
-- hidden device id). Real customers' reviews are never touched. Paste into the SQL Editor and run it; the
-- result says how many were deleted.
with deleted as (
  delete from public.reviews
  where device_id = '00000000-0000-4000-8000-000000000500'
  returning 1
)
select count(*) as test_reviews_deleted from deleted;
