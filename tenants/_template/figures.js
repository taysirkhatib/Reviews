// FIGURES: a small figure standing on each question's box on the rating page (tenants/blend/figures.js is an example, with
// its pictures in icons/). null = none.
export const FIGURES = null;

// THE SCENE around the card of a shop designed in its folder, on the rating page, the page after sending and the sign-in; super
// admin's small phone shows it too. null = none.
//   wall, band         the page behind the card and the band along the card's top (CSS backgrounds)
//   badge              the picture on the page after sending, instead of the heart
//   mark               the drawing in the middle of the divider, in the colour of the words (74 x 22 px)
//   card, pad          a card of its own (CSS) and the space inside it: [top, sides, bottom] in px
//   room, width        the space around that card for pictures ([top, sides, bottom] in px), and how wide it may get
//   art                those pictures, drawn behind the card: [{ src, style }] (tenants/cfc/figures.js is an example)
//   logo               the logo as it stands on these pages: { src, style } (src when it differs from look.js's)
//   say, thanks        how "Your opinion matters!" and "Thank you!" are written (CSS)
//   script, letters    the fonts of palette.css (--font-script, --font-body), for super admin's phone; add new ones to
//                      SUPERADMIN.fonts in vite.config.js
export const SCENE = null;
