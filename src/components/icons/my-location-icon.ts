import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("maptiler-routing-my-location-icon")
export class MaptilerRoutingMyLocationIconElement extends LitElement {
  /** @internal */
  static styles = css`
    svg {
      display: block;
    }

    path {
      fill: none;
      stroke: var(--mt-routing-icon-color, currentColor);
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `;

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="24" height="24" viewBox="0 0 24 24">
        <path d="M6 11.6842L18 6L12.3158 18L11.0526 12.9474L6 11.6842Z" />
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-my-location-icon": MaptilerRoutingMyLocationIconElement;
  }
}
