import { Component } from "react";
import { ERRORS } from "../lib/errors";
import { Button } from "./Parts";

// THE SAFETY NET: what breaks while it is drawn leaves a line and a button in its place, never a blank page. Another address
// (`at`) tries again. The details go to the browser's console.
export default class ErrorBoundary extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidCatch(error, info) {
    console.error("Rately: unexpected error", error, info?.componentStack);
  }

  componentDidUpdate(before) {
    if (this.state.broken && before.at !== this.props.at) this.setState({ broken: false });
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <section className="card blank" role="alert">
        <h2>{ERRORS.crashed}</h2>
        <Button kind="line" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </section>
    );
  }
}
