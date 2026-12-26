// A SHOP'S LOOK as the preview's variables (styles/phone.css)
export { readable } from "../../src/core/colours";

export const lookVars = (look) => ({
  "--p-page": look.page,
  "--p-card": look.card,
  "--p-text": look.text,
  "--p-stars": look.stars,
  "--p-button": look.button,
  "--p-on": look.onButton,
  "--p-font": `'${look.font}'`,
});
