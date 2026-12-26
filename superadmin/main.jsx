import { createRoot } from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./ui/ErrorBoundary";
// the look, in this order: small.css (narrow screens) changes the ones before it
import "./styles/base.css";
import "./styles/frame.css";
import "./styles/signin.css";
import "./styles/page.css";
import "./styles/figures.css";
import "./styles/lists.css";
import "./styles/tables.css";
import "./styles/forms.css";
import "./styles/charts.css";
import "./styles/reports.css";
import "./styles/editor.css";
import "./styles/phone.css";
import "./styles/newshop.css";
import "./styles/popups.css";
import "./styles/small.css";

const container = document.getElementById("root");
// never inside another website's frame, where a hidden copy could trick a signed-in admin into clicking (hosts that read
// dist/admin/_headers refuse it too)
if (window.top !== window.self) {
  container.textContent = "This page can't be shown inside another website. Open it in its own tab.";
} else {
  // (no StrictMode: running every effect twice would connect two phones at the first sign-in)
  createRoot(container).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
