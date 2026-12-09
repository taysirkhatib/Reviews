import { Component } from "react";
import AppBar from "./AppBar";
import Card from "./Card";
import Icon from "./Icon";
import "./styles/card.css";
import "./ErrorBoundary.css";

const RELOADED_AT = "blend-error-reload"; // when the page last reloaded itself, to never loop

// After a new version is published, a page left open may ask for a file that no longer exists.
const isOldFiles = (error) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch dynamically|ChunkLoadError/i.test(
    String(error && (error.message || error))
  );

function reloadedRecently() {
  try {
    return Date.now() - Number(sessionStorage.getItem(RELOADED_AT) || 0) < 30000;
  } catch {
    return true; // storage blocked: don't risk a reload loop
  }
}

// SAFETY NET around the whole app: an unexpected error shows a calm screen with RELOAD instead of a blank page.
// When the error is only old files after an update, it reloads once by itself to get the new version.
// The details go to the browser console. Kept simple on purpose: no data, no network, nothing that can fail.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("BLEND: unexpected error", error, info && info.componentStack);
    if (isOldFiles(error) && !reloadedRecently()) {
      try {
        sessionStorage.setItem(RELOADED_AT, String(Date.now()));
      } catch {
        return;
      }
      window.location.reload();
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const customer = !window.location.hash.startsWith("#/");
    return (
      <Card className="rate login crash">
        <AppBar />
        <div className="crash-box" role="alert">
          <span className="crash-icon" aria-hidden="true">
            <Icon name="refresh" size={20} />
          </span>
          <p className="crash-title">Something went wrong</p>
          <p className="crash-text">
            {customer
              ? "The page hit an unexpected problem. Please tap reload and rate again."
              : "The page hit an unexpected problem. Your reviews and settings are safe."}
          </p>
        </div>
        <button className="btn" onClick={() => window.location.reload()}>
          RELOAD
        </button>
      </Card>
    );
  }
}
