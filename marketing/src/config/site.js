// WHERE THE BUTTONS LEAD. Fill these in before going live; while one is empty, its button leads nowhere (the form says that
// it could not be sent).
export const SITE = {
  // "Book a demo" and the two packages: the address of the function that takes the form (supabase/functions/demo-request),
  // like https://<project>.supabase.co/functions/v1/demo-request
  demoForm: "",
  // "Ask us" under the questions: the WhatsApp number shop owners write to, digits only, with the country code (961…)
  whatsapp: "",
};

// Opens WhatsApp with this first message written
export const messageLink = (message) =>
  SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}` : "#contact";

export const DEMO_LINK = "#demo"; // opens the pop-up (sections/demo/Demo.jsx)
