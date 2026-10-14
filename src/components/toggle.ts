import { LitElement, css, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";

import styles from "./toggle.css?inline";

@customElement("maptiler-routing-toggle")
export class MaptilerRoutingToggle extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Boolean, reflect: true }) checked: boolean = false;

  constructor() {
    super();
    this.addEventListener("click", (event) => {
      this.#handleClick(event);
    });
    this.addEventListener("keydown", (event) => {
      this.#handleClick(event);
    });
  }

  connectedCallback() {
    super.connectedCallback();
    this.setAttribute("tabindex", "0");
  }

  #handleClick(event: Event) {
    if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
    event.stopPropagation();
    this.checked = !this.checked;
    this.dispatchEvent(new CustomEvent("change"));
  }

  protected willUpdate() {
    this.setAttribute("aria-checked", this.checked ? "true" : "false");
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-toggle": MaptilerRoutingToggle;
  }
}
