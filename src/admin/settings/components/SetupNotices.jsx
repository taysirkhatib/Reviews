import Notice from "./Notice";

// The database hasn't got branches / account tools yet.
export function DatabaseSetup() {
  return (
    <Notice tone="setup" title="One-time database update">
      In Supabase, open <b>SQL Editor</b> and run <code>supabase/schema.sql</code>, then{" "}
      <code>supabase/roles.sql</code> (both are safe to run again: nothing is lost). Then reload this page.
    </Notice>
  );
}

// The server function that creates logins isn't reachable yet.
export function FunctionSetup({ fn }) {
  return (
    <Notice tone="setup" title="One more step to create logins from here">
      <ol className="set-steps">
        <li>
          In Supabase, open <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via Editor</b>.
        </li>
        <li>
          Name it <code>admin-accounts</code>, paste the file <code>supabase/functions/admin-accounts/index.ts</code>,
          then <b>Deploy</b>.
        </li>
        <li>
          In the function&apos;s settings, switch <b>off</b> &quot;Verify JWT&quot; (the function checks the admin itself),
          then reload this page.
        </li>
      </ol>
      <p className="set-hint">
        Until then, branches, links and QR codes work; logins can be made in Supabase (Authentication → Users)
        and given their branch under Accounts.{fn?.message ? ` (${fn.message})` : ""}
      </p>
    </Notice>
  );
}
