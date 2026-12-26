// FLOORS: each branch's floor (site_settings "floor:<branch id>"; src/floor/floor.js says what is in it) and the ratings of
// its tables (supabase/migrations/008_tables.sql). Every function returns { data, error }.
import { QUESTIONS } from "./questions";
import { supabase } from "./supabase";

const answer = ({ data, error }) => {
  if (!error) return { data, error: null };
  return { data: null, error: Object.assign(error, { aborted: error.name === "AbortError" || /abort/i.test(error.message || "") }) };
};
const within = (query, signal) => (signal ? query.abortSignal(signal) : query).then(answer);

// The saved floor: { floor (null = none yet), at }. `at` goes back as it came with saveFloor.
export async function getFloor(branchId, signal = null) {
  const query = supabase.from("site_settings").select("value, updated_at").eq("key", `floor:${branchId}`);
  const { data, error } = await within(query, signal);
  return error ? { data: null, error } : { data: { floor: data[0]?.value || null, at: data[0]?.updated_at || null }, error: null };
}

// data: { at }, or { conflict: true } when somebody else saved this floor after `seen`.
export const saveFloor = (branchId, floor, seen) => supabase.rpc("save_floor", { branch: branchId, floor, seen }).then(answer);

// The tables' ratings since `from` (ISO time), and each table's totals since `weekFrom`: { now, rows, week }.
export const getTables = (branchId, from, weekFrom, signal = null) =>
  within(
    supabase.rpc("dashboard_tables", { branch: branchId, from_at: from, week_from: weekFrom, questions: QUESTIONS.map((q) => q.key) }),
    signal
  );
