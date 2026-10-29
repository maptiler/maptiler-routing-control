import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

import { type RoutingRoute } from "@maptiler/sdk";
import { formatDistance } from "../format.ts";
import { localeConverter, t } from "../i18n/index.ts";
import type { DistanceUnit, Locale } from "../types.ts";
import styles from "./route-detail.css?inline";

import "./button.ts";
import "./icons/caret-icon.ts";
import "./icons/maneuver-icon.ts";

@customElement("maptiler-routing-route-detail")
export class MaptilerRoutingRouteDetail extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Object }) route?: RoutingRoute;
  @property({ type: String }) distanceUnit: DistanceUnit = "km";
  @property({ converter: localeConverter }) locale?: Locale;

  #handleBackClick() {
    this.dispatchEvent(new CustomEvent("back"));
  }

  protected render(): TemplateResult | symbol {
    if (!this.route) return nothing;

    // Steps hang off the legs rather than the route itself, so a multi-waypoint route has several batches.
    const steps = this.route.legs.flatMap((leg) => leg.steps ?? []);

    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <div class="header">
        <maptiler-routing-button plain class="back-button" aria-label=${t("backToResults", this.locale)} @click=${this.#handleBackClick}>
          <maptiler-routing-caret-icon type="left"></maptiler-routing-caret-icon>
        </maptiler-routing-button>
        <h2 class="heading">${t("routeOverview", this.locale)}</h2>
      </div>

      <div class="steps">
        ${steps.map(
          (step) => html`
            <div class="step">
              <maptiler-routing-maneuver-icon class="step-icon" .type=${step.maneuver?.type ?? "none"}></maptiler-routing-maneuver-icon>
              <div class="step-detail">
                <div class="step-instruction">${step.maneuver?.instruction ?? step.streetName ?? ""}</div>
                <div class="step-length">${formatDistance(step.length, this.distanceUnit, this.locale)}</div>
              </div>
            </div>
          `,
        )}
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-route-detail": MaptilerRoutingRouteDetail;
  }
}
