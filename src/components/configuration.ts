import { LitElement, css, html, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";

import "@maptiler/geocoding-control";
import type { Feature, MaptilerGeocoderEvent } from "@maptiler/geocoding-control";
import type { ModeOfTransport, RoutingLocation } from "../types.js";
import styles from "./configuration.css?inline";

import "./button-set.js";
import "./button.js";
import "./dropdown.js";
import "./icons/add-icon.js";
import "./icons/clear-icon.js";
import "./icons/hamburger-icon.js";
import "./icons/mode-of-transport-icon.js";
import "./icons/pin-icon.js";
import "./icons/trash-can-icon.js";
import "./select.js";

@customElement("maptiler-routing-configuration")
export class MaptilerRoutingConfiguration extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) apiKey?: string;
  @property({ type: String, reflect: true }) modeOfTransport: ModeOfTransport = "car";

  // locations are identified by a unique id to allow deleting & dragging to be correctly executed in DOM
  @state() locations: RoutingLocation[] = [{ id: 1 }, { id: 2 }];
  #nextLocationId = 3;

  addLocation() {
    this.locations = [...this.locations.slice(0, -1), { id: this.#nextLocationId++ }, ...this.locations.slice(-1)];
  }

  updateLocation(id: number, feature?: Feature) {
    if (feature === undefined) {
      this.clearLocation(id);
    } else {
      this.locations = this.locations.map((location) => (location.id === id ? { id, lng: feature.center[0], lat: feature.center[1] } : location));
    }
  }

  clearLocation(id: number) {
    this.locations = this.locations.map((location) => (location.id === id ? { id } : location));
  }

  removeLocation(id: number) {
    this.locations = this.locations.filter((location) => location.id !== id);
  }

  #handleModeOfTransportChange(modeOfTransport: ModeOfTransport) {
    this.modeOfTransport = modeOfTransport;

    // this.dispatchEvent(
    //   new CustomEvent("change", {
    //     detail: { modeOfTransport: this.modeOfTransport },
    //     bubbles: true,
    //     composed: true,
    //   }),
    // );
  }

  render() {
    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <maptiler-routing-button-set class="mode-of-transport">
        <maptiler-routing-button
          ?selected=${this.modeOfTransport === "car"}
          @click=${() => {
            this.#handleModeOfTransportChange("car");
          }}
        >
          <maptiler-routing-mode-of-transport-icon modeOfTransport="car" slot="icon-start"></maptiler-routing-mode-of-transport-icon>
          Car
        </maptiler-routing-button>
        <maptiler-routing-button
          ?selected=${this.modeOfTransport === "truck"}
          @click=${() => {
            this.#handleModeOfTransportChange("truck");
          }}
        >
          <maptiler-routing-mode-of-transport-icon modeOfTransport="truck" slot="icon-start"></maptiler-routing-mode-of-transport-icon>
          Truck
        </maptiler-routing-button>
        <maptiler-routing-button
          ?selected=${this.modeOfTransport === "bike"}
          @click=${() => {
            this.#handleModeOfTransportChange("bike");
          }}
        >
          <maptiler-routing-mode-of-transport-icon modeOfTransport="bike" slot="icon-start"></maptiler-routing-mode-of-transport-icon>
          Bike
        </maptiler-routing-button>
        <maptiler-routing-button
          ?selected=${this.modeOfTransport === "walk"}
          @click=${() => {
            this.#handleModeOfTransportChange("walk");
          }}
        >
          <maptiler-routing-mode-of-transport-icon modeOfTransport="walk" slot="icon-start"></maptiler-routing-mode-of-transport-icon>
          Walk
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
                    apiKey=${this.apiKey}
                    class="geocoder"
                    style=${styleMap({ "z-index": 1000 - index })}
                    placeholder=${first ? "From" : last ? "To" : "Stop"}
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
          Add a stop
        </maptiler-routing-button>
      </div>

      <div class="mode-of-transport-config">
        <maptiler-routing-select
          .options=${[
            { label: "Fast", value: "fast" },
            { label: "Short", value: "short" },
            { label: "Balanced", value: "balanced" },
          ]}
          value="fast"
          style="width: 9.5em"
        ></maptiler-routing-select>

        <maptiler-routing-dropdown label="Now" style="width: 6.875em"> </maptiler-routing-dropdown>

        <maptiler-routing-dropdown label="Avoid" style="width: 5.625em"> </maptiler-routing-dropdown>
      </div>

      <!-- <div style="background:red;width:100%;height: 25px"></div> -->
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-configuration": MaptilerRoutingConfiguration;
  }
}
