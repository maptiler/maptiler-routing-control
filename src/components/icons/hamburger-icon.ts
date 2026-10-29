import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("maptiler-routing-hamburger-icon")
export class MaptilerRoutingHamburgerIconElement extends LitElement {
  /** @internal */
  static styles = css`
    svg {
      display: block;
    }

    path {
      stroke: var(--mt-routing-icon-color, currentColor);
      stroke-width: 2px;
      stroke-linecap: round;
    }
  `;

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="24" height="24" viewBox="0 0 24 24">
        <path d="M19 7L5 7" />
        <path d="M19 12L5 12" />
        <path d="M19 17L5 17" />
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-hamburger-icon": MaptilerRoutingHamburgerIconElement;
  }
}
