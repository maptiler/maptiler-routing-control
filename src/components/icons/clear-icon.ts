import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("maptiler-routing-clear-icon")
export class MaptilerRoutingClearIconElement extends LitElement {
  /** @internal */
  static styles = css`
    svg {
      display: block;
    }

    path {
      stroke: var(--mt-routing-icon-color, currentColor);
      stroke-width: 1.6px;
      stroke-linecap: round;
    }
  `;

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="16" height="16" viewBox="0 0 16 16">
        <path d="M12 4L4 12M4 4L12 12"/>
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-clear-icon": MaptilerRoutingClearIconElement;
  }
}
