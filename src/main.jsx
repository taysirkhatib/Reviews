import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/theme.css";
import "./styles/appbar.css";
import "./styles/questions.css";
import "./styles/comment-box.css";
import "./styles/contact-box.css";
import "./styles/dashboard.css";
import "./styles/rate.css";
import "./styles/dash-polish.css";
import "./styles/rate-theme.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
