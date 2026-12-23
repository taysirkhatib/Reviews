import { SUPABASE_URL } from "../../core/env";
import { restHeaders } from "../../core/rest";
import { SHOP } from "../../core/shop";
import { orderTypeOf } from "@shop/orderTypes";

// THE BRANCH THIS PAGE RATES. Each branch's QR code opens the site with ?branch=<code>; without it the
// rating goes to the default branch (so a one-store company, and QR codes printed before branches existed,
// need nothing).
export function branchCodeFromUrl() {
  const code = new URLSearchParams(window.location.search).get("branch");
  return code && code.trim() ? code.trim().toLowerCase() : null;
}

// THE ORDER TYPE of this rating link (?type=inhouse / takeaway, tenants/<shop>/orderTypes.js), or null for a link without
// one (or with a type that isn't in the list). The page looks the same either way.
export function orderTypeFromUrl() {
  const key = (new URLSearchParams(window.location.search).get("type") || "").trim().toLowerCase();
  return orderTypeOf(key) ? key : null;
}

// Looks the code up in this shop (supabase/migrations/001_shops.sql, branch_for_rating). Resolves to
//   { status: "open", id, name } | { status: "closed", name } | { status: "unknown" } | { status: "error" }
export async function lookupBranch(code) {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/branch_for_rating`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify({ shop_slug: SHOP.slug, branch_code: code }),
    });
    // 404: the database has no branches yet, so no branch link can be valid
    if (response.status === 404) return { status: "unknown" };
    if (!response.ok) return { status: "error" };
    const [branch] = await response.json();
    if (!branch) return { status: "unknown" };
    return branch.active ? { status: "open", id: branch.id, name: branch.name } : { status: "closed", name: branch.name };
  } catch {
    return { status: "error" };
  }
}
