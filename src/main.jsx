import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@shop/palette.css";
import "./ui/styles/base.css";
import "./ui/styles/animations.css";
import App from "./App";
import ErrorBoundary from "./ui/ErrorBoundary";
import Splash from "./ui/Splash";
import { applyEffectSettings } from "./core/effect";
import { applyPageSettings } from "./core/pages";
import { applyQuestionSettings } from "./core/questions";
import { applyFieldSettings } from "./core/fields";
import { loadShop } from "./core/shop";

const container = document.getElementById("root");

// Clickjacking guard: the site never runs inside another website's frame, where an invisible copy of the
// dashboard could trick a signed-in owner into clicking (deleting reviews, changing settings). Hosts that read
// dist/_headers block this too; this covers every other host.
if (window.top !== window.self) {
  container.textContent = "This page can't be shown inside another website. Open it in its own tab.";
} else {
  const root = createRoot(container);

  // The shop (core/shop.js) and its settings from Settings (the questions' wording, the falling effect, the extra
  // pages) come first, so nobody sees the old wording flash by. Usually that takes a moment; if it's slow the
  // company header shows meanwhile, and after 3 s the file's wording (and no effect) is used.
  const slow = setTimeout(() => root.render(<Splash />), 400);
  loadShop().then(({ settings }) => {
    clearTimeout(slow);
    applyQuestionSettings(settings.questions);
    applyFieldSettings(settings.fields);
    applyEffectSettings(settings.effect);
    applyPageSettings(settings);
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>
    );
  });
}
