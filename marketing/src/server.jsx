// The page as HTML, for build.mjs
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

export const render = () =>
  renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
