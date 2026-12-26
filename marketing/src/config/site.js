// WHERE THE BUTTONS LEAD. Fill these in before going live; while one is empty, its button stays on the page.
export const SITE = {
  // "Contact us": the WhatsApp number shop owners write to, digits only, with the country code (961…)
  whatsapp: "",
  // "Sign in": the address where shops sign in
  signIn: "",
};

// Opens WhatsApp with the first message written. about: what they ask for ("Rately Pro")
export const contactLink = (about = "Rately") =>
  SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hello, I'd like to know more about ${about}.`)}` : "#contact";

export const SIGN_IN_LINK = SITE.signIn || "#top";
