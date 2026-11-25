import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { choose } from "lit/directives/choose.js";

export type LocationOptionType = "my-location" | "select-from-map";

// @TODO stand-ins for the icons the designs give these options
@customElement("maptiler-routing-location-option-icon")
export class MaptilerRoutingLocationOptionIconElement extends LitElement {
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

  @property({ type: String, reflect: true }) type: LocationOptionType = "my-location";

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="16" height="16" viewBox="0 0 24 24">
        ${choose(this.type, [
          ["my-location", () => svg`<path d="M3 11 L21 3 L13 21 L11 13 Z" />`],
          ["select-from-map", () => svg`<path d="M12 4 V20 M4 12 H20" />`],
        ])}
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-location-option-icon": MaptilerRoutingLocationOptionIconElement;
  }
}
