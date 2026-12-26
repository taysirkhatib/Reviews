import Notice from "./Notice";

// The database misses something this page needs (a file in supabase/migrations/ still has to be run).
export function DatabaseSetup() {
  return (
    <Notice tone="setup" title="Not ready yet">
      This part isn&apos;t set up yet. Please contact Rately.
    </Notice>
  );
}
