-- REMOVE AI REPORT TEST DATA: deletes everything supabase/ai-test-data.sql added: its reviews (they all
-- carry its hidden device id) and its three "(AI test)" branches. Real customers' rows are never touched.
-- A test branch that somehow got a real review is kept (closed instead), so nothing real is lost.
-- Paste into the SQL Editor and run it; the result says what was deleted.
with gone_reviews as (
  delete from public.reviews where device_id = '00000000-0000-4000-8000-0000000000a1' returning 1
)
select (select count(*) from gone_reviews) as test_reviews_deleted;

-- the AI test reports made from that data (once the reports table exists)
do $$
begin
  if to_regclass('public.ai_reports') is not null then
    execute $q$delete from public.ai_reports
               where branch_id in (select id from public.branches where code like 'ai-test-%')$q$;
  end if;
end
$$;

update public.branches b set active = false
where b.code in ('ai-test-hamra', 'ai-test-achrafieh', 'ai-test-verdun')
  and exists (select 1 from public.reviews r where r.branch_id = b.id);

delete from public.branches b
where b.code in ('ai-test-hamra', 'ai-test-achrafieh', 'ai-test-verdun')
  and not exists (select 1 from public.reviews r where r.branch_id = b.id);
