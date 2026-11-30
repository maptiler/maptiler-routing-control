import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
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
  @property({ attribute: "aria-label" }) ariaLabel: string | null = null;
  /** Unavailable, but unlike `disabled` still reached by focus - for a reason given alongside it to be found too. */
  @property({ attribute: "aria-disabled" }) ariaDisabled: string | null = null;

  constructor() {
    super();
    this.addEventListener("click", (e) => {
      if (this.disabled) {
        e.stopImmediatePropagation();
      }
    });
  }

  protected render(): TemplateResult | symbol {
    return html`
      <button ?disabled=${this.disabled} part="button" aria-label=${this.ariaLabel ?? nothing} aria-disabled=${this.ariaDisabled ?? nothing}>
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
