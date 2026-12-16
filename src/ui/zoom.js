// THE PAGE ZOOM: on computer screens the whole site is drawn at 90% (PAGE_ZOOM in src/ui/styles/base.css),
// like the browser's own zoom set to 90%. The browser reports positions (getBoundingClientRect, clientX,
// innerWidth…) on screen, but a panel placed with top / left inside the page is zoomed again, so code that
// places things from those numbers divides them by pageZoom() first.
export const pageZoom = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
