import { LitElement, css, html, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

import "./button.js";
import styles from "./select.css?inline";

export interface SelectOption {
  label: string;
  value: string;
}

@customElement("maptiler-routing-select")
export class MaptilerRoutingSelect extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ attribute: false }) options: SelectOption[] = [];
  @property({ type: String }) value: string = "";
  @property({ type: Boolean, reflect: true }) open: boolean = false;
  @property({ type: Boolean, reflect: true }) disabled: boolean = false;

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

  #handleOptionClick(optionValue: string, e: Event) {
    e.stopPropagation();

    this.value = optionValue;
    this.open = false;

    this.dispatchEvent(
      new CustomEvent("change", {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected render(): TemplateResult | symbol {
    /* eslint-disable @typescript-eslint/unbound-method */
    const displayOption = this.options.find((o) => o.value === this.value) ?? (this.options[0] as SelectOption | undefined);

    return html`
      <div class="select-wrapper" @focusout=${this.#handleFocusOut}>
        <maptiler-routing-button part="button" class="trigger-button" ?disabled=${this.disabled} ?selected=${this.open} @click=${this.toggle} aria-expanded=${this.open}>
          <div>${displayOption?.label}</div>

          <svg slot="icon-end" class="caret" viewBox="0 0 16 16" fill="none">
            <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </maptiler-routing-button>

        <div class="options-container" part="dropdown">
          ${this.options
            .filter((option) => option !== displayOption)
            .map(
              (option) => html`
                <button
                  class="option ${this.value === option.value ? "selected" : ""}"
                  @click=${(e: Event) => {
                    this.#handleOptionClick(option.value, e);
                  }}
                  aria-selected=${this.value === option.value}
                  role="option"
                >
                  ${option.label}
                </button>
              `,
            )}
        </div>
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-select": MaptilerRoutingSelect;
  }
}
