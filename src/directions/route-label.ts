import { LitElement, css, html, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

import styles from "./route-label.css?inline";

/** What a route carries at the middle of its line on the map - how long it takes. */
@customElement("maptiler-directions-route-label")
export class MaptilerDirectionsRouteLabel extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) label: string = "";
  @property({ type: String }) action: string = "";

  constructor() {
    super();

    this.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      this.click();
    });
  }

  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("role", "button");
    this.setAttribute("tabindex", "0");
    // The map measures a marker's element the moment it is added, to tell which labels cover one another.
    if (!this.hasUpdated) this.performUpdate();
  }

  protected willUpdate() {
    this.setAttribute("aria-label", [this.action, this.label].filter(Boolean).join(", "));
  }

  protected render(): TemplateResult | symbol {
    return html`${this.label}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-directions-route-label": MaptilerDirectionsRouteLabel;
  }
}
