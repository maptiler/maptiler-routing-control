import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

import styles from "./number-input.css?inline";

@customElement("maptiler-routing-number-input")
export class MaptilerRoutingNumberInput extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Number }) value?: number;
  @property({ type: String }) unit?: string;
  @property({ type: Number }) min?: number;
  @property({ type: Number }) max?: number;
  @property({ type: Number }) step?: number;
  @property({ type: Boolean, reflect: true }) disabled: boolean = false;

  #handleChange(event: Event) {
    const input = event.target as HTMLInputElement;
    this.dispatchEvent(
      new CustomEvent("change", {
        detail: { value: input.value === "" ? undefined : input.valueAsNumber },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected render(): TemplateResult | symbol {
    return html`
      <input
        type="number"
        min=${this.min ?? nothing}
        max=${this.max ?? nothing}
        step=${this.step ?? nothing}
        .value=${this.value === undefined ? "" : String(this.value)}
        ?disabled=${this.disabled}
        @change=${(e: Event) => {
          this.#handleChange(e);
        }}
      />
      ${this.unit ? html`<span class="unit">${this.unit}</span>` : nothing}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-number-input": MaptilerRoutingNumberInput;
  }
}
