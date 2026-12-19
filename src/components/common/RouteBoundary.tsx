import { tr } from "../../i18n";
import { Component, type ReactNode } from "react";

export class RouteBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    console.warn("Route could not be loaded.");
  }
  render() {
    if (this.state.failed)
      return (
        <main className="p-xl flex flex-col gap-lg">
          <h1>{tr("Page unavailable")}</h1>
          <p role="alert">
            {tr("The page could not load. Check your connection and reload this page.")}
          </p>
          <button className="ui-button" type="button" onClick={() => window.location.reload()}>
            {tr("Reload page")}
          </button>
          <a className="ui-button" href="#today">
            {tr("Return to workspace")}
          </a>
        </main>
      );
    return this.props.children;
  }
}
