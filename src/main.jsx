import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./config/palette.css";
import "./ui/styles/base.css";
import "./ui/styles/animations.css";
import App from "./App";
import Splash from "./ui/Splash";
import { applyQuestionSettings } from "./core/questions";
import { fetchQuestionSettings } from "./core/siteSettings";

const root = createRoot(document.getElementById("root"));

// The questions' wording from Settings comes first, so nobody sees the old wording flash by. Usually that
// takes a moment; if it's slow the company header shows meanwhile, and after 3 s the file's wording is used.
const slow = setTimeout(() => root.render(<Splash />), 400);
fetchQuestionSettings().then(({ data }) => {
  clearTimeout(slow);
  applyQuestionSettings(data);
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
