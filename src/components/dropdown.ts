import { LitElement, css, html, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

import "./button.ts";
import styles from "./dropdown.css?inline";

@customElement("maptiler-routing-dropdown")
export class MaptilerRoutingDropdown extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) label: string = "";
  @property({ type: Boolean, reflect: true }) open: boolean = false;
  @property({ type: Boolean, reflect: true }) disabled: boolean = false;
  @property({ type: Boolean, reflect: true }) leftAligned: boolean = false;

  constructor() {
    super();
    this.addEventListener("focusout", (e) => {
      this.#handleFocusOut(e);
    });
  }

  toggle() {
    if (this.disabled) return;
    this.open = !this.open;
  }

  #handleFocusOut(e: FocusEvent) {
    const related = e.relatedTarget as Node | null;
    if (!related || (!this.contains(related) && !this.shadowRoot?.contains(related))) {
      this.open = false;
    }
  }

  protected render(): TemplateResult | symbol {
    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <maptiler-routing-button part="button" class="trigger-button" ?disabled=${this.disabled} ?selected=${this.open} @click=${this.toggle} aria-expanded=${this.open}>
        <div>${this.label}</div>

        <svg slot="icon-end" class="caret" viewBox="0 0 16 16" fill="none">
          <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </maptiler-routing-button>

      <div class="dropdown-content" tabindex="-1" part="content">
        <slot></slot>
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-dropdown": MaptilerRoutingDropdown;
  }
}
