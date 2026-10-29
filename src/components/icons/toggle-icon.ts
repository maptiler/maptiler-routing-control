import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

@customElement("maptiler-routing-toggle-icon")
export class MaptilerRoutingToggleIconElement extends LitElement {
  /** @internal */
  static styles = css`
    svg {
      display: block;
    }

    path {
      fill: var(--mt-routing-toggle-icon-color, #444952);
    }
  `;

  @property({ type: Boolean, reflect: true }) collapsed: boolean = false;

  protected render(): TemplateResult | symbol {
    return svg`
      <svg width="33" height="33" viewBox="-4.5 -4.5 33 33">
        ${
          this.collapsed
            ? svg`<path d="M6.9834 19.6475C7.53568 19.6475 7.9834 19.1997 7.9834 18.6475V13.6475C7.9834 12.0424 9.24395 10.7317 10.8291 10.6514L16.1719 10.6475L13.6445 13.2207C13.4516 13.403 13.3311 13.6619 13.3311 13.9482C13.3313 14.5002 13.7791 14.948 14.3311 14.9482C14.6551 14.9482 14.9423 14.7927 15.125 14.5537L20.0156 9.66309L15.1035 4.75098C14.9201 4.52857 14.6418 4.38672 14.3311 4.38672C13.779 4.38692 13.3312 4.83467 13.3311 5.38672C13.3311 5.69953 13.4753 5.97874 13.7002 6.16211L16.1719 8.64746H10.9668C8.21301 8.65641 5.9834 10.8916 5.9834 13.6475V18.6475C5.9834 19.1997 6.43111 19.6475 6.9834 19.6475Z"/>`
            : svg`<path d="M17.6351 7.75736L13.3924 12L17.6351 16.2426L16.2428 17.6349L12.0001 13.3923L7.75749 17.6349L6.3652 16.2426L10.6078 12L6.3652 7.75736L7.75749 6.36507L12.0001 10.6077L16.2428 6.36507L17.6351 7.75736Z"/>`
        }
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-toggle-icon": MaptilerRoutingToggleIconElement;
  }
}
