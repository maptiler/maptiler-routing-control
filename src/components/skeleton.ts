import { LitElement, css, unsafeCSS } from "lit";
import { customElement } from "lit/decorators.js";

import styles from "./skeleton.css?inline";

@customElement("maptiler-routing-skeleton")
export class MaptilerRoutingSkeleton extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("aria-hidden", "true");
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-skeleton": MaptilerRoutingSkeleton;
  }
}
