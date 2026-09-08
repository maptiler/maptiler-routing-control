import { LitElement, css, html, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";

import "@maptiler/geocoding-control";
import type { Feature, MaptilerGeocoderEvent } from "@maptiler/geocoding-control";
import { t } from "../i18n/index.ts";
import type { Avoidances, CarOptions, Locale, Location, Profile, SimpleLocale } from "../types.ts";
import styles from "./configuration.css?inline";

import "./button-set.ts";
import "./button.ts";
import "./departure-time.ts";
import "./dropdown.ts";
import "./icons/add-icon.ts";
import "./icons/caret-icon.ts";
import "./icons/clear-icon.ts";
import "./icons/hamburger-icon.ts";
import "./icons/pin-icon.ts";
import "./icons/profile-icon.ts";
import "./icons/trash-can-icon.ts";
import "./select.ts";
import "./toggle.ts";

export declare namespace MaptilerRoutingConfiguration {
  export interface Config {
    locations: Array<Location | undefined>;
    profile: Profile;
    departureTime?: string;
    carOptions: CarOptions;
  }
  export interface ValidConfig extends Config {
    locations: Location[];
  }

  export type ConfigChangeEvent = CustomEvent<Config>;
  export type ConfigValidEvent = CustomEvent<ValidConfig>;
  export type ConfigInvalidEvent = CustomEvent<Config>;
}

type Prop = keyof MaptilerRoutingConfiguration;
interface InternalLocation extends Partial<Location> {
  id: number;
}

@customElement("maptiler-routing-configuration")
export class MaptilerRoutingConfiguration extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) apiKey?: string;
  @property({ type: String }) profile: Profile = "car";
  @property({ type: Object }) carOptions: CarOptions = {
    mode: "fastest",
    avoidances: {
      tolls: false,
      highway: false,
      ferry: false,
    },
  };
  @property({ type: Object }) departureTime?: Date;
  @property({ type: Object }) locale?: Locale;
  @property({ type: Object }) geocodingLanguage?: SimpleLocale;

  // locations are identified by a unique id to allow deleting & dragging to be correctly executed in DOM
  @state() locations: InternalLocation[] = [{ id: 1 }, { id: 2 }];
  #nextLocationId = 3;

  /** Helps to trigger logic only after this instance gets fully initialized */
  #isInitialized = false;

  protected firstUpdated() {
    this.#isInitialized = true;
  }

  addLocation() {
    this.locations = [...this.locations.slice(0, -1), { id: this.#nextLocationId++ }, ...this.locations.slice(-1)];
  }

  updateLocation(id: number, feature?: Feature) {
    if (feature === undefined) {
      this.clearLocation(id);
    } else {
      this.locations = this.locations.map((location) => (location.id === id ? { id, lon: feature.center[0], lat: feature.center[1] } : location));
    }
  }

  clearLocation(id: number) {
    const location = this.locations.find((location) => location.id === id);
    if (location && "lon" in location && "lat" in location) {
      this.locations = this.locations.map((location) => (location.id === id ? { id } : location));
    }
  }

  removeLocation(id: number) {
    if (this.locations.length > 2) {
      this.locations = this.locations.filter((location) => location.id !== id);
    }
  }

  #handleProfileChange(profile: Profile) {
    this.profile = profile;
  }

  #handleDepartureTimeChange(event: CustomEvent<{ value: Date }>) {
    this.departureTime = event.detail.value;
  }

  #handleCarOptionsModeChange(event: CustomEvent<{ value: CarOptions["mode"] }>) {
    this.carOptions = { ...this.carOptions, mode: event.detail.value };
  }

  #handleCarOptionsAvoidanceChange(avoidance: keyof Avoidances) {
    this.carOptions = { ...this.carOptions, avoidances: { ...this.carOptions.avoidances, [avoidance]: !this.carOptions.avoidances?.[avoidance] } };
  }

  #getDepartureTimeAsISOString(date: Date) {
    return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }

  willUpdate(changedProperties: Map<Prop, unknown>) {
    if (!this.#isInitialized) return;

    if ((["locations", "profile", "departureTime", "carOptions"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      const transformedLocations = this.locations.map(({ lon, lat }) => (lon !== undefined && lat !== undefined ? { lon, lat } : undefined));

      this.dispatchEvent(
        new CustomEvent("configchange", {
          detail: {
            locations: transformedLocations,
            profile: this.profile,
            departureTime: this.departureTime && this.#getDepartureTimeAsISOString(this.departureTime),
            carOptions: this.carOptions,
          },
          bubbles: true,
          composed: true,
        }) satisfies MaptilerRoutingConfiguration.ConfigChangeEvent,
      );

      if (transformedLocations.every((location) => location !== undefined)) {
        this.dispatchEvent(
          new CustomEvent("configvalid", {
            detail: {
              locations: transformedLocations,
              profile: this.profile,
              departureTime: this.departureTime && this.#getDepartureTimeAsISOString(this.departureTime),
              carOptions: this.carOptions,
            },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerRoutingConfiguration.ConfigValidEvent,
        );
      } else if ((changedProperties.get("locations") as typeof this.locations | undefined)?.every(({ lon, lat }) => lon !== undefined && lat !== undefined)) {
        this.dispatchEvent(
          new CustomEvent("configinvalid", {
            detail: {
              locations: transformedLocations,
              profile: this.profile,
              departureTime: this.departureTime && this.#getDepartureTimeAsISOString(this.departureTime),
              carOptions: this.carOptions,
            },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerRoutingConfiguration.ConfigInvalidEvent,
        );
      }
    }
  }

  render() {
    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <maptiler-routing-button-set class="profile">
        <maptiler-routing-button
          ?selected=${this.profile === "car"}
          @click=${() => {
            this.#handleProfileChange("car");
          }}
        >
          <maptiler-routing-profile-icon profile="car" slot="icon-start"></maptiler-routing-profile-icon>
          ${t("profileCar", this.locale)}
        </maptiler-routing-button>
        <maptiler-routing-button
          ?selected=${this.profile === "truck"}
          @click=${() => {
            this.#handleProfileChange("truck");
          }}
        >
          <maptiler-routing-profile-icon profile="truck" slot="icon-start"></maptiler-routing-profile-icon>
          ${t("profileTruck", this.locale)}
        </maptiler-routing-button>
        <maptiler-routing-button
          ?selected=${this.profile === "bicycle"}
          @click=${() => {
            this.#handleProfileChange("bicycle");
          }}
        >
          <maptiler-routing-profile-icon profile="bicycle" slot="icon-start"></maptiler-routing-profile-icon>
          ${t("profileBicycle", this.locale)}
        </maptiler-routing-button>
        <maptiler-routing-button
          ?selected=${this.profile === "pedestrian"}
          @click=${() => {
            this.#handleProfileChange("pedestrian");
          }}
        >
          <maptiler-routing-profile-icon profile="pedestrian" slot="icon-start"></maptiler-routing-profile-icon>
          ${t("profilePedestrian", this.locale)}
        </maptiler-routing-button>
      </maptiler-routing-button-set>

      <div>
        <div class="location-list">
          ${repeat(
            this.locations,
            ({ id }) => id,
            ({ id }, index) => {
              const first = index === 0;
              const last = index === this.locations.length - 1;
              return html`
                <div class="location">
                  <maptiler-routing-button plain class="hamburger-icon-button">
                    <maptiler-routing-hamburger-icon></maptiler-routing-hamburger-icon>
                  </maptiler-routing-button>

                  <maptiler-geocoder
                    .apiKey=${this.apiKey}
                    class="geocoder"
                    style=${styleMap({ "z-index": 1000 - index })}
                    .placeholder=${first ? t("locationPlaceholderFrom", this.locale) : last ? t("locationPlaceholderTo", this.locale) : t("locationPlaceholderStop", this.locale)}
                    .types=${["municipality", "municipal_district", "locality", "neighbourhood", "place", "postal_code", "address", "road", "poi"]}
                    .language=${this.geocodingLanguage}
                    @pick=${(event: MaptilerGeocoderEvent.PickEvent) => {
                      this.updateLocation(id, event.detail.feature);
                    }}
                    @querychange=${() => {
                      this.clearLocation(id);
                    }}
                    @queryclear=${() => {
                      this.clearLocation(id);
                    }}
                  >
                    <maptiler-routing-pin-icon slot="search-icon" .type=${last ? "pin" : "circle"}></maptiler-routing-pin-icon>
                    <maptiler-routing-clear-icon slot="clear-icon"></maptiler-routing-clear-icon>
                  </maptiler-geocoder>

                  <maptiler-routing-button
                    plain
                    ?disabled=${first || last}
                    @click=${() => {
                      this.removeLocation(id);
                    }}
                    class="delete-icon-button"
                  >
                    <maptiler-routing-trash-can-icon></maptiler-routing-trash-can-icon>
                  </maptiler-routing-button>
                </div>
              `;
            },
          )}
        </div>

        <maptiler-routing-button plain @click=${this.addLocation} class="add-location-button">
          <maptiler-routing-add-icon slot="icon-start"></maptiler-routing-add-icon>
          ${t("addStop", this.locale)}
        </maptiler-routing-button>
      </div>

      <div class="profile-config">
        <maptiler-routing-select
          .options=${[
            { label: t("modeFastest", this.locale), value: "fastest" satisfies CarOptions["mode"] },
            { label: t("modeShortest", this.locale), value: "shortest" satisfies CarOptions["mode"] },
            { label: t("modeBalanced", this.locale), value: "balanced" satisfies CarOptions["mode"] },
          ]}
          .value="fast"
          style="flex-basis: 9.5em"
          @change=${this.#handleCarOptionsModeChange}
        ></maptiler-routing-select>

        <maptiler-routing-departure-time
          .departureTime=${this.departureTime}
          .locale=${this.locale}
          @change=${this.#handleDepartureTimeChange}
          style="flex-basis: 8em"
        ></maptiler-routing-departure-time>

        <maptiler-routing-dropdown label=${t("avoid", this.locale)} style="flex-basis: 5.625em">
          <div
            class="option"
            tabindex="-1"
            @click=${() => {
              this.#handleCarOptionsAvoidanceChange("tolls");
            }}
          >
            <div class="option-label">${t("avoidTolls", this.locale)}</div>
            <maptiler-routing-toggle
              class="option-input"
              ?checked=${this.carOptions.avoidances?.tolls}
              @change=${() => {
                this.#handleCarOptionsAvoidanceChange("tolls");
              }}
            ></maptiler-routing-toggle>
          </div>
          <div
            class="option"
            tabindex="-1"
            @click=${() => {
              this.#handleCarOptionsAvoidanceChange("highway");
            }}
          >
            <div class="option-label">${t("avoidHighways", this.locale)}</div>
            <maptiler-routing-toggle
              class="option-input"
              ?checked=${this.carOptions.avoidances?.highway}
              @change=${() => {
                this.#handleCarOptionsAvoidanceChange("highway");
              }}
            ></maptiler-routing-toggle>
          </div>
          <div
            class="option"
            tabindex="-1"
            @click=${() => {
              this.#handleCarOptionsAvoidanceChange("ferry");
            }}
          >
            <div class="option-label">${t("avoidFerries", this.locale)}</div>
            <maptiler-routing-toggle
              class="option-input"
              ?checked=${this.carOptions.avoidances?.ferry}
              @change=${() => {
                this.#handleCarOptionsAvoidanceChange("ferry");
              }}
            ></maptiler-routing-toggle>
          </div>
        </maptiler-routing-dropdown>
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-configuration": MaptilerRoutingConfiguration;
  }
}
