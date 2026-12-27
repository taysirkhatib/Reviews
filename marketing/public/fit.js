// THE SIZE OF THE PAGE: tells the styles how wide the window is, as a plain number (--window; used in src/styles/base.css
// and wherever a picture has to fit a phone). It runs in the head, so the page has its right size before it shows.
{
  const page = document.documentElement;
  new ResizeObserver(() => page.style.setProperty("--window", page.clientWidth)).observe(page);
  page.style.setProperty("--window", page.clientWidth);
}
