// PRINTING AN AI REPORT: opens the sheet alone in a new window with the site's styles, and prints it (or saves it as PDF):
// false when the browser blocked the window.
export function printSheet(sheet, title) {
  const win = window.open("", "_blank");
  if (!win) return false;
  const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map((el) => el.outerHTML).join("");
  win.document.write(
    `<!DOCTYPE html><html style="background:#fff"><head><meta charset="utf-8"><base href="${document.baseURI}">${styles}</head>` +
      `<body class="air-print">${sheet.outerHTML}</body></html>`
  );
  win.document.close();
  win.document.title = title; // as text: a branch name is never read as HTML
  const go = () => {
    win.focus();
    win.print();
  };
  if (win.document.readyState === "complete") setTimeout(go, 300);
  else win.addEventListener("load", () => setTimeout(go, 300));
  return true;
}
