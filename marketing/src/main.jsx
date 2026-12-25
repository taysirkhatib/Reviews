import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.jsx";

const root = document.getElementById("root");
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// the built page already holds its HTML (build.mjs); while developing it is empty
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
