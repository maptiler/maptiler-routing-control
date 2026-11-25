import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("maptiler-routing-select-from-map-icon")
export class MaptilerRoutingSelectFromMapIconElement extends LitElement {
  /** @internal */
  static styles = css`
    svg {
      display: block;
    }

    path {
      fill: var(--mt-routing-icon-color, currentColor);
    }
  `;

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="24" height="24" viewBox="0 0 24 24">
        <path d="M18.9844 12.9846H12.9844V18.9846H11.0154V12.9846H5.01538V11.0156H11.0154V5.01562H12.9844V11.0156H18.9844V12.9846Z" />
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-select-from-map-icon": MaptilerRoutingSelectFromMapIconElement;
  }
}
