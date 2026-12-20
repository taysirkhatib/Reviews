// AI REPORTS: reads the saved reports (public.ai_reports, supabase/ai-reports.sql) and asks the server
// function supabase/functions/ai-report to write new ones. The database decides who reads which (ai-reports.sql).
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

// Asks the server to write the reports of the last full week / month. Answers at once; the reports appear
// in the table within a few minutes. scope "all": every branch and the company (the ones missing);
// scope "one" with force: that branch (or the company, branchId null) again.
// Returns { data, error: { message, setup } | null }.
export async function makeAiReports({ kind, scope = "all", branchId = null, force = false }) {
  const { data, error } = await supabase.functions.invoke("ai-report", {
    body: { kind, scope, branch_id: branchId, force },
  });
  if (!error) return { data, error: null };
  const response = error.context;
  let payload = null;
  try {
    payload = await response?.clone?.().json();
  } catch {
    /* not JSON */
  }
  if (payload?.error) return { data: null, error: { message: payload.error, setup: Boolean(payload.setup) } };
  return {
    data: null,
    error: {
      message:
        response?.status === 404
          ? "The ai-report server function isn't deployed yet (README, \"AI reports\")."
          : payload?.message || error.message,
      setup: true,
    },
  };
}
