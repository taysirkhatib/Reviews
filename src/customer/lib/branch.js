import { SUPABASE_URL } from "../../core/env";
import { restHeaders } from "../../core/rest";
import { SHOP } from "../../core/shop";
import { ORDER_TYPES, orderTypeOf } from "../../core/orderTypes";

// THE BRANCH THIS PAGE RATES. Each branch's QR code opens the site with ?branch=<code>; without it the
// rating goes to the default branch (so a one-store company, and QR codes printed before branches existed,
// need nothing).
export function branchCodeFromUrl() {
  const code = new URLSearchParams(window.location.search).get("branch");
  return code && code.trim() ? code.trim().toLowerCase() : null;
}

// THE ORDER TYPE of this rating link (?type=inhouse / takeaway, core/orderTypes.js). A link without one, like the plain address
// or a table's, is in-house. null in a shop with one QR code a branch: it doesn't tell them apart.
export function orderTypeFromUrl() {
  const key = (new URLSearchParams(window.location.search).get("type") || "").trim().toLowerCase();
  if (orderTypeOf(key)) return key;
  return ORDER_TYPES.length > 1 ? ORDER_TYPES[0].key : null;
}

// THE TABLE of this rating link (?table=<code>, in the QR code on a table; src/floor/floor.js), or null.
export function tableCodeFromUrl() {
  const code = (new URLSearchParams(window.location.search).get("table") || "").trim().toLowerCase();
  return /^[a-z0-9]{4,12}$/.test(code) ? code : null;
}

// That table's name to show under the branch's ("Table 5"), or null: a table that is gone, or a database without tables yet
// (supabase/migrations/008_tables.sql, table_for_rating). The rating counts either way.
export async function lookupTable(branchCode, code) {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/table_for_rating`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify({ shop_slug: SHOP.slug, branch_code: branchCode, table_code: code }),
    });
    const name = response.ok ? await response.json() : null;
    return typeof name === "string" ? name : null;
  } catch {
    return null;
  }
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
