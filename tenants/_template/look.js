// THE LOOK IN SHORT: this folder's colours (palette.css) and name (brand.js) as the six colours, lettering and words that
// super admin shows and changes (Rating page > Look). Plain data only; keep it in step with those two files.
//
// What is saved there wins over this file. Only the rating page of a shop with a folder of its own keeps the colours
// of that folder: there the saved ones are the dashboard's.
//
//   page, card, text       the background, the boxes on it and the words
//   stars                  the stars, the icons and the fine lines
//   button, onButton       the big button and its words
//   font                   the lettering of the shop's name: "Courier Prime", "Space Grotesk", "Playfair Display" or "Montserrat"
//   title, subtitle        the shop's name on its pages ("" = its name in super admin) and the small line under it
//   logo                   the address of a picture shown instead of the name, or ""
//   other                  the six colours of its other side, for the Dark / Light switch in super admin: light for a dark
//                          design, dark for a light one. null = made from the colours above
export const LOOK = {
  page: "#0f1013",
  card: "#15171b",
  text: "#f4f4f1",
  stars: "#e0ae52",
  button: "#f2b33d",
  onButton: "#14161b",
  font: "Space Grotesk",
  title: "",
  subtitle: "",
  logo: "",
  other: null,
};
