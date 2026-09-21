import { LitElement, css, html, nothing, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";

import { type RoutingRoute } from "@maptiler/client"; // @TODO replace with @maptiler/sdk when routing is available there
import { localeConverter, t } from "../i18n/index.ts";
import type { DistanceUnit, Locale, Profile } from "../types.ts";
import styles from "./route-tile.css?inline";

import "./button.ts";
import "./icons/detail-icon.ts";

@customElement("maptiler-routing-route-tile")
export class MaptilerRoutingRouteTile extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Object }) route?: RoutingRoute;
  @property({ type: String }) distanceUnit: DistanceUnit = "km";
  @property({ type: String }) profile?: Profile;
  @property({ type: String }) departureTime?: string;
  @property({ converter: localeConverter }) locale?: Locale;

  #handleOuterButtonClick(event: Event) {
    if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent("outerclick"));
  }

  #handleInnerButtonClick(event: Event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent("innerclick"));
  }

  #getFormattedDuration(duration: number) {
    // @TODO use Intl.DurationFormat instead if we switch to TypeScript >=6.0.0 before release

    /* eslint-disable @typescript-eslint/restrict-template-expressions */
    if (duration < 60) {
      return `${Math.round(duration)}s`;
    }
    if (duration < 60 * 60) {
      if (Math.round(duration % 60) === 0) return `${Math.floor(duration / 60)}m`;
      return `${Math.floor(duration / 60)}m ${Math.round(duration % 60)}s`;
    }
    duration = Math.round(duration / 60);
    if (duration < 24 * 60) {
      if (Math.round(duration % 60) === 0) return `${Math.floor(duration / 60)}h`;
      return `${Math.floor(duration / 60)}h ${Math.round(duration % 60)}m`;
    }
    duration = Math.round(duration / 60);
    if (Math.round(duration % 24) === 0) return `${Math.floor(duration / 24)}d`;
    return `${Math.floor(duration / 24)}d ${Math.round(duration % 24)}h`;
    /* eslint-enable @typescript-eslint/restrict-template-expressions */
  }

  render() {
    if (!this.route) return nothing;

    const totalTime = this.#getFormattedDuration(this.route.summary.totalTime);
    const arrivalDate = this.departureTime ? new Date(this.departureTime) : new Date();
    arrivalDate.setSeconds(arrivalDate.getSeconds() + this.route.summary.totalTime);
    const arrival = arrivalDate.toLocaleTimeString(this.locale, { hour: "numeric", minute: "numeric" });
    const totalLength = this.route.summary.totalLength.toLocaleString(this.locale, {
      style: "unit",
      maximumFractionDigits: 1,
      unit: this.distanceUnit === "mi" ? "mile" : "kilometer",
    });
    const notes = [
      this.route.summary.highway ? t("usesHighway", this.locale) : undefined,
      this.route.summary.toll ? t("tollsRequired", this.locale) : t("noTollsRequired", this.locale),
      this.route.summary.ferry ? t("includesFerry", this.locale) : undefined,
    ].filter((note): note is string => note !== undefined);
    const notesText = new Intl.ListFormat(this.locale, { style: "long", type: "conjunction" }).format(notes);

    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <div class="tile" role="button" tabindex="0" @click=${this.#handleOuterButtonClick} @keydown=${this.#handleOuterButtonClick}>
        <div class="detail">
          <div class="total-time">${totalTime}</div>
          <div class="summary">
            <div class="summary-item">
              <maptiler-routing-detail-icon type="clock"></maptiler-routing-detail-icon>
              ${arrival} ${t("eta", this.locale)}
            </div>
            <div class="summary-item">
              <maptiler-routing-detail-icon type="route"></maptiler-routing-detail-icon>
              ${totalLength}
            </div>
          </div>

          ${this.profile === "car" || this.profile === "truck" ? html` <div class="notes">${notesText}</div> ` : nothing}
        </div>

        <maptiler-routing-button class="open-detail" aria-label=${t("openRouteDetail", this.locale)} @click=${this.#handleInnerButtonClick}>
          <svg slot="icon-start" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g clip-path="url(#clip0_430_4649)">
              <path
                d="M6.9834 19.6475C7.53568 19.6475 7.9834 19.1997 7.9834 18.6475V13.6475C7.9834 12.0424 9.24395 10.7317 10.8291 10.6514L16.1719 10.6475L13.6445 13.2207C13.4516 13.403 13.3311 13.6619 13.3311 13.9482C13.3313 14.5002 13.7791 14.948 14.3311 14.9482C14.6551 14.9482 14.9423 14.7927 15.125 14.5537L20.0156 9.66309L15.1035 4.75098C14.9201 4.52857 14.6418 4.38672 14.3311 4.38672C13.779 4.38692 13.3312 4.83467 13.3311 5.38672C13.3311 5.69953 13.4753 5.97874 13.7002 6.16211L16.1719 8.64746H10.9668C8.21301 8.65641 5.9834 10.8916 5.9834 13.6475V18.6475C5.9834 19.1997 6.43111 19.6475 6.9834 19.6475Z"
                fill="#6B7C93"
              />
            </g>
            <defs>
              <clipPath id="clip0_430_4649">
                <rect width="24" height="24" fill="white" />
              </clipPath>
            </defs>
          </svg>
        </maptiler-routing-button>
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-route-tile": MaptilerRoutingRouteTile;
  }
}
