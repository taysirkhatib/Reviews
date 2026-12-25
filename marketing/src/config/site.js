// WHERE THE BUTTONS LEAD. Fill these in before going live; while one is empty, its button stays on the page.
export const SITE = {
  // "Contact us": the WhatsApp number shop owners write to, digits only, with the country code (961…)
  whatsapp: "",
  // "Sign in": the address where shops sign in
  signIn: "",
};

const HELLO = "Hello, I'd like to know more about Rately.";

export const CONTACT_LINK = SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(HELLO)}` : "#top";
export const SIGN_IN_LINK = SITE.signIn || "#top";
