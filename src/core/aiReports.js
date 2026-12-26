// AI REPORTS: reads the saved reports (public.ai_reports). The database decides who reads which
// (supabase/migrations/002_ai_reports_shops.sql); new ones are written on schedule, or asked for in super admin.
import { supabase } from "./supabase";

const LIST_COLUMNS = "id, created_at, kind, branch_id, period_start, period_end, period_label, error";

// The reports of one kind ("weekly" | "monthly") for one branch (branchId; null = the company overview), newest
// period first, without their contents. One branch at a time, so years of reports fit: 1000 weekly reports are
// about 19 years (counting every branch together, 500 would have been about 6 months with 20 branches).
export const listAiReports = (kind, branchId = null) => {
  const query = supabase.from("ai_reports").select(LIST_COLUMNS).eq("kind", kind);
  return (branchId ? query.eq("branch_id", branchId) : query.is("branch_id", null))
    .order("period_start", { ascending: false })
    .limit(1000);
};

// One whole report: the numbers (stats) and the text (report).
export const getAiReport = (id) => supabase.from("ai_reports").select("*").eq("id", id).maybeSingle();
