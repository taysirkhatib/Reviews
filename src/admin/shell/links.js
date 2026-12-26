// LINKS to the shop's own pages, for Settings and the dashboard's Tables, and copying them.

// The rating page's address for a branch: its QR code points here. The default branch uses the plain
// site address (so QR codes printed before branches existed keep working); others add ?branch=<code>.
// type: an order type's key (core/orderTypes.js) adds ?type=<key>: one QR code for in-house, one for takeaway.
export function reviewLink(branch, type = null) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = "";
  if (branch && !branch.is_default) url.searchParams.set("branch", branch.code);
  if (type) url.searchParams.set("type", type);
  return url.href.replace(/#$/, "");
}

// The rating page's address from a table's QR code (src/floor/floor.js). It always names the branch, so a printed code
// stays right when another branch becomes the default one.
export function tableLink(branch, code) {
  const url = new URL(reviewLink(branch));
  url.searchParams.set("branch", branch.code);
  url.searchParams.set("table", code);
  return url.href;
}

// The address of another customer page (route "#/reviews"), for the whole site or one branch.
export function pageLink(route, branchCode = null) {
  const url = new URL(window.location.href);
  url.search = "";
  if (branchCode) url.searchParams.set("branch", branchCode);
  url.hash = route;
  return url.href;
}

// The same without https://, for showing on screen.
export const shortLink = (link) => link.replace(/^https?:\/\//, "");

// Copies text to the clipboard (with a fallback for http:// addresses). Resolves to true if it worked.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      /* not allowed */
    }
    area.remove();
    return copied;
  }
}
