import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("maptiler-routing-add-icon")
export class MaptilerRoutingAddIconElement extends LitElement {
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
      <svg width="14" height="14" viewBox="0 0 14 14">
        <path d="M 7 0 A 7 7 0 0 0 0 7 A 7 7 0 0 0 7 14 A 7 7 0 0 0 14 7 A 7 7 0 0 0 7 0 z M 7 3.5 A 0.5 0.5 0 0 1 7.5 4 L 7.5 6.5 L 10 6.5 A 0.5 0.5 0 0 1 10.5 7 A 0.5 0.5 0 0 1 10 7.5 L 7.5 7.5 L 7.5 10 A 0.5 0.5 0 0 1 7 10.5 A 0.5 0.5 0 0 1 6.5 10 L 6.5 7.5 L 4 7.5 A 0.5 0.5 0 0 1 3.5 7 A 0.5 0.5 0 0 1 4 6.5 L 6.5 6.5 L 6.5 4 A 0.5 0.5 0 0 1 7 3.5 z "/>
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-add-icon": MaptilerRoutingAddIconElement;
  }
}
