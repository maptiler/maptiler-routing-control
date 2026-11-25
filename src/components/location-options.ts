import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";

import { localeConverter, t, type Translations } from "../i18n/index.js";
import type { Locale } from "../types.js";
import styles from "./location-options.css?inline";

import "./button.js";
import "./icons/location-option-icon.js";

/**
 * How it stands with where the device is: ready to be asked, being found, not found, refused by the browser - or
 * not to be had on this page at all, which leaves the option out.
 */
export type MyLocationStatus = "unavailable" | "ready" | "finding" | "failed" | "blocked";

const MY_LOCATION_NOTES: Partial<Record<MyLocationStatus, keyof Translations>> = {
  finding: "myLocationFinding",
  failed: "myLocationFailed",
  blocked: "myLocationBlocked",
};

/**
 * What a location offers besides the places a search found - shown under the field being written in, in the
 * room the geocoder's own list of places would take, and only while that list has nothing in it.
 *
 * Each option is only asked for here: `mylocation` and `selectfrommap` say which, and finding the place is up
 * to whoever listens - who tells how it goes with the device's location through `myLocation`.
 */
@customElement("maptiler-routing-location-options")
export class MaptilerRoutingLocationOptions extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ converter: localeConverter }) locale?: Locale;

  @property({ type: String, attribute: "my-location" }) myLocation: MyLocationStatus = "ready";

  /** Whether a place can be picked on a map, which takes a map that passes its clicks on - as the control's does. */
  @property({ type: Boolean, attribute: "can-select-from-map" }) canSelectFromMap: boolean = false;

  #handleMyLocationClick() {
    if (this.myLocation === "finding" || this.myLocation === "blocked") return;

    this.dispatchEvent(new CustomEvent("mylocation"));
  }

  #handleSelectFromMapClick() {
    this.dispatchEvent(new CustomEvent("selectfrommap"));
  }

  #renderMyLocation(): TemplateResult | symbol {
    if (this.myLocation === "unavailable") return nothing;

    const note = MY_LOCATION_NOTES[this.myLocation];
    const blocked = this.myLocation === "blocked";

    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <maptiler-routing-button
        plain
        class=${classMap({ option: true, "my-location": true, blocked })}
        .ariaDisabled=${blocked ? "true" : null}
        @click=${this.#handleMyLocationClick}
      >
        <maptiler-routing-location-option-icon slot="icon-start" type="my-location"></maptiler-routing-location-option-icon>
        <span class="option-text">
          <span class="option-label">${t("myLocation", this.locale)}</span>
          ${note ? html`<span class="option-note" aria-hidden="true">${t(note, this.locale)}</span>` : nothing}
        </span>
      </maptiler-routing-button>
      <div class="visually-hidden" role="status">${note ? t(note, this.locale) : nothing}</div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  protected render(): TemplateResult | symbol {
    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      ${this.#renderMyLocation()}
      ${this.canSelectFromMap
        ? html`
            <maptiler-routing-button plain class="option select-from-map" @click=${this.#handleSelectFromMapClick}>
              <maptiler-routing-location-option-icon slot="icon-start" type="select-from-map"></maptiler-routing-location-option-icon>
              ${t("selectFromMap", this.locale)}
            </maptiler-routing-button>
          `
        : nothing}
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-location-options": MaptilerRoutingLocationOptions;
  }
}
