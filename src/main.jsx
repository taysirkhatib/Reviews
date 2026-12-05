import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./config/palette.css";
import "./ui/styles/base.css";
import "./ui/styles/animations.css";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
