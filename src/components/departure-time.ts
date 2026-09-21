import { LitElement, css, html, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";

import { localeConverter, t } from "../i18n/index.ts";
import type { Locale } from "../types.ts";
import styles from "./departure-time.css?inline";

import "./button.ts";
import "./icons/detail-icon.ts";

type Prop = keyof MaptilerRoutingDepartureTime;

@customElement("maptiler-routing-departure-time")
export class MaptilerRoutingDepartureTime extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: Object }) departureTime?: Date;
  @property({ converter: localeConverter }) locale?: Locale;

  /** Helps to trigger logic only after this instance gets fully initialized */
  #isInitialized = false;

  protected firstUpdated() {
    this.#isInitialized = true;
  }

  #handlePreviousDayClick() {
    const departureTime = this.departureTime ?? new Date();
    this.departureTime = new Date(departureTime);
    this.departureTime.setDate(this.departureTime.getDate() - 1);
  }

  #handleNextDayClick() {
    const departureTime = this.departureTime ?? new Date();
    this.departureTime = new Date(departureTime);
    this.departureTime.setDate(this.departureTime.getDate() + 1);
  }

  #handlePreviousTimeClick() {
    const departureTime = this.departureTime ?? new Date();
    this.departureTime = new Date(departureTime);
    const minutes = this.departureTime.getMinutes();
    if (minutes % 15 !== 0) {
      this.departureTime.setMinutes(Math.floor(minutes / 15) * 15);
    } else {
      this.departureTime.setMinutes(minutes - 15);
    }
  }

  #handleNextTimeClick() {
    const departureTime = this.departureTime ?? new Date();
    this.departureTime = new Date(departureTime);
    const minutes = this.departureTime.getMinutes();
    if (minutes % 15 !== 0) {
      this.departureTime.setMinutes(Math.ceil(minutes / 15) * 15);
    } else {
      this.departureTime.setMinutes(minutes + 15);
    }
  }

  #handleNowClick() {
    this.departureTime = undefined;
  }

  willUpdate(changedProperties: Map<Prop, unknown>) {
    if (!this.#isInitialized) return;

    if ((["departureTime"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      this.dispatchEvent(new CustomEvent("change", { detail: { value: this.departureTime } }));
    }
  }

  render() {
    const departureTime = this.departureTime ?? new Date();
    const now = new Date();
    const isToday = departureTime.getFullYear() === now.getFullYear() && departureTime.getMonth() === now.getMonth() && departureTime.getDate() === now.getDate();
    const isNow = isToday && departureTime.getHours() === now.getHours() && departureTime.getMinutes() === now.getMinutes();
    const formattedDateTime = departureTime.toLocaleString(this.locale, { day: "numeric", month: "numeric", hour: "numeric", minute: "numeric" });
    const formattedDate = departureTime.toLocaleDateString(this.locale, { day: "numeric", month: "numeric" });
    const formattedTime = departureTime.toLocaleTimeString(this.locale, { hour: "numeric", minute: "numeric" });

    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <maptiler-routing-dropdown label=${isNow ? t("now", this.locale) : isToday ? formattedTime : formattedDateTime}>
        <div class="option date">
          <maptiler-routing-button plain class="caret-button" @click=${this.#handlePreviousDayClick}>
            <maptiler-routing-caret-icon slot="icon-start" type="left"></maptiler-routing-caret-icon>
          </maptiler-routing-button>
          <div class="label">${isToday ? t("today", this.locale) : formattedDate}</div>
          <maptiler-routing-button plain class="caret-button" @click=${this.#handleNextDayClick}>
            <maptiler-routing-caret-icon slot="icon-start" type="right"></maptiler-routing-caret-icon>
          </maptiler-routing-button>
        </div>
        <div class="option time">
          <maptiler-routing-button plain class="caret-button" @click=${this.#handlePreviousTimeClick}>
            <maptiler-routing-caret-icon slot="icon-start" type="left"></maptiler-routing-caret-icon>
          </maptiler-routing-button>
          <div class="label">${formattedTime}</div>
          <maptiler-routing-button plain class="caret-button" @click=${this.#handleNextTimeClick}>
            <maptiler-routing-caret-icon slot="icon-start" type="right"></maptiler-routing-caret-icon>
          </maptiler-routing-button>
        </div>
        <maptiler-routing-button plain @click=${this.#handleNowClick} class="now-button">
          <maptiler-routing-add-icon slot="icon-start"></maptiler-routing-add-icon>
          ${t("now", this.locale)}
        </maptiler-routing-button>
      </maptiler-routing-dropdown>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-departure-time": MaptilerRoutingDepartureTime;
  }
}
