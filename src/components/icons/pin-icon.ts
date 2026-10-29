import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { choose } from "lit/directives/choose.js";

export type PinType = "pin" | "circle";

@customElement("maptiler-routing-pin-icon")
export class MaptilerRoutingPinIconElement extends LitElement {
  /** @internal */
  static styles = css`
    svg {
      display: block;
    }

    path {
      fill: var(--mt-routing-icon-color, currentColor);
    }
  `;

  @property({ type: String, reflect: true }) type: PinType = "pin";

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="20" height="20" viewBox="0 0 20 20">
        ${choose(this.type, [
          [
            "pin",
            () =>
              svg`<path d="M9.99951 2C6.46777 2.00017 3.59521 4.69186 3.59521 8C3.59526 13.2803 9.50479 17.6872 9.75635 17.9092C9.82505 17.9692 9.91213 17.9999 9.99951 18C10.0871 18 10.1749 17.9694 10.2437 17.9092C10.4955 17.687 16.4047 13.2802 16.4048 8C16.4048 4.69175 13.5314 2 9.99951 2ZM9.99951 5.04883C11.7483 5.04883 13.1664 6.4877 13.1665 8.2627C13.1665 10.0378 11.7484 11.4775 9.99951 11.4775C8.25078 11.4773 6.8335 10.0377 6.8335 8.2627C6.83364 6.48782 8.25087 5.04902 9.99951 5.04883Z"/>`,
          ],
          [
            "circle",
            () =>
              svg`<path fill-rule="evenodd" clip-rule="evenodd" d="M10 4C13.3134 4.00026 15.9999 6.68651 16 10C15.9999 13.3135 13.3134 15.9997 10 16C6.6865 15.9998 3.99909 13.3135 3.99902 10C3.99909 6.68647 6.6865 4.0002 10 4ZM10 7C8.34315 7 7 8.34315 7 10C7 11.6569 8.34315 13 10 13C11.6569 13 13 11.6569 13 10C13 8.34315 11.6569 7 10 7Z"/>`,
          ],
        ])}
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-pin-icon": MaptilerRoutingPinIconElement;
  }
}
