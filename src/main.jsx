import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./config/palette.css";
import "./shared/styles/base.css";
import "./shared/styles/animations.css";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
