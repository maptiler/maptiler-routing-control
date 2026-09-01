import { LitElement, css, html, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";

import styles from "./button.css?inline";

@customElement("maptiler-routing-button")
export class MaptilerRoutingButton extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Boolean, reflect: true }) selected: boolean = false;
  @property({ type: Boolean, reflect: true }) disabled: boolean = false;
  @property({ type: Boolean, reflect: true }) plain: boolean = false;

  constructor() {
    super();
    this.addEventListener("click", (e) => {
      if (this.disabled) {
        e.stopImmediatePropagation();
      }
    });
  }

  render() {
    return html`
      <button ?disabled=${this.disabled} part="button">
        <slot name="icon-start"></slot>
        <slot></slot>
        <slot name="icon-end"></slot>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-button": MaptilerRoutingButton;
  }
}
