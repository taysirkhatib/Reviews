import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./config/palette.css";
import "./ui/styles/base.css";
import "./ui/styles/animations.css";
import App from "./App";
import Splash from "./ui/Splash";
import { applyEffectSettings } from "./core/effect";
import { applyQuestionSettings } from "./core/questions";
import { fetchSiteSettings } from "./core/siteSettings";

const root = createRoot(document.getElementById("root"));

// The settings from Settings (the questions' wording, the falling effect) come first, so nobody sees the old
// wording flash by. Usually that takes a moment; if it's slow the company header shows meanwhile, and after
// 3 s the file's wording (and no effect) is used.
const slow = setTimeout(() => root.render(<Splash />), 400);
fetchSiteSettings().then(({ data }) => {
  clearTimeout(slow);
  applyQuestionSettings(data.questions);
  applyEffectSettings(data.effect);
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
