import { LitElement, css, html, unsafeCSS } from "lit";
import { customElement } from "lit/decorators.js";

import styles from "./button-set.css?inline";

@customElement("maptiler-routing-button-set")
export class MaptilerRoutingButtonSet extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-button-set": MaptilerRoutingButtonSet;
  }
}
