import { LitElement, css, svg, type TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("maptiler-routing-trash-can-icon")
export class MaptilerRoutingTrashCanIconElement extends LitElement {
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
      <svg width="24" height="24" viewBox="4 4 24 24">
        <path d="M22.16 10.7273H9.84C9.61722 10.7273 9.40356 10.8135 9.24603 10.9669C9.0885 11.1204 9 11.3285 9 11.5455C9 11.7624 9.0885 11.9706 9.24603 12.124C9.40356 12.2774 9.61722 12.3636 9.84 12.3636H10.12V21.6364C10.12 21.998 10.2675 22.3449 10.5301 22.6006C10.7926 22.8563 11.1487 23 11.52 23H20.48C20.8513 23 21.2074 22.8563 21.4699 22.6006C21.7325 22.3449 21.88 21.998 21.88 21.6364V12.3636H22.16C22.3828 12.3636 22.5964 12.2774 22.754 12.124C22.9115 11.9706 23 11.7624 23 11.5455C23 11.3285 22.9115 11.1204 22.754 10.9669C22.5964 10.8135 22.3828 10.7273 22.16 10.7273ZM20.2 21.3636H11.8V12.3636H20.2V21.3636ZM12.36 8.81818C12.36 8.60119 12.4485 8.39308 12.606 8.23964C12.7636 8.0862 12.9772 8 13.2 8H18.8C19.0228 8 19.2364 8.0862 19.394 8.23964C19.5515 8.39308 19.64 8.60119 19.64 8.81818C19.64 9.03518 19.5515 9.24328 19.394 9.39672C19.2364 9.55016 19.0228 9.63636 18.8 9.63636H13.2C12.9772 9.63636 12.7636 9.55016 12.606 9.39672C12.4485 9.24328 12.36 9.03518 12.36 8.81818Z" />
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-trash-can-icon": MaptilerRoutingTrashCanIconElement;
  }
}
