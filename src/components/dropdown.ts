import { LitElement, css, html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";

import "./button.js";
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
  @property({ type: Boolean, reflect: true }) plain: boolean = false;

  /** Whether something was given to open the dropdown with, in which case the label and caret stand down. */
  @state() hasTrigger: boolean = false;

  @query(".dropdown-content") private content?: HTMLElement;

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

  #handleTriggerSlotChange(event: Event) {
    this.hasTrigger = (event.target as HTMLSlotElement).assignedElements().length > 0;
  }

  /**
   * The content hangs from the button's right side, and so can reach past the left edge of what the dropdown is
   * shown in - such as the routing panel, which cuts off whatever is past its edges. There it hangs from the left.
   */
  protected updated(changedProperties: PropertyValues<this>) {
    if (!changedProperties.has("open") || !this.open || !this.content) return;

    this.content.classList.remove("left-aligned");

    const { left } = this.content.getBoundingClientRect();

    if (left < this.#getBounds().left) this.content.classList.add("left-aligned");
  }

  /** The component the dropdown is in that cuts off what is past its edges, or else the page. */
  #getBounds(): DOMRect {
    for (let root = this.getRootNode(); root instanceof ShadowRoot; root = root.host.getRootNode()) {
      if (getComputedStyle(root.host).overflowX !== "visible") return root.host.getBoundingClientRect();
    }

    return document.documentElement.getBoundingClientRect();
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
      <maptiler-routing-button
        part="button"
        class="trigger-button"
        ?plain=${this.plain}
        ?disabled=${this.disabled}
        ?selected=${this.open}
        @click=${this.toggle}
        aria-expanded=${this.open}
        aria-label=${this.label || nothing}
      >
        <slot name="trigger" @slotchange=${this.#handleTriggerSlotChange}></slot>

        ${this.hasTrigger
          ? nothing
          : html`
              <div>${this.label}</div>

              <svg slot="icon-end" class="caret" viewBox="0 0 16 16" fill="none">
                <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            `}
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
