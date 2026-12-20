// AI REPORTS: reads the saved reports (public.ai_reports, supabase/ai-reports.sql) and asks the server
// function supabase/functions/ai-report to write new ones. Only owners and admins can read them.
import { supabase } from "./supabase";

const LIST_COLUMNS = "id, created_at, kind, branch_id, period_start, period_end, period_label, error";

// The reports of one kind ("weekly" | "monthly"), newest period first, without their contents.
export const listAiReports = (kind) =>
  supabase.from("ai_reports").select(LIST_COLUMNS).eq("kind", kind).order("period_start", { ascending: false }).limit(500);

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
