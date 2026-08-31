import { LitElement, css, html, nothing, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";

import { ServiceError, config, routing, type RoutingResponse, type RoutingRoute } from "@maptiler/client"; // @TODO replace with @maptiler/sdk when routing is available there
import type { ApiErrorCode, DistanceUnit, Locale, SimpleLocale } from "../types.js";
import styles from "./router.css?inline";

import "./configuration.js";
import type { MaptilerRoutingConfiguration } from "./configuration.js";
import "./route-tile.js";

type Prop = keyof MaptilerRoutingRouter;

@customElement("maptiler-routing-router")
export class MaptilerRoutingRouter extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String }) distanceUnit: DistanceUnit = "km";
  @property({ type: String }) locale: Locale = "en-150";

  @state() input?: MaptilerRoutingConfiguration.ValidConfig = {
    profile: "car",
    locations: [],
    carOptions: { mode: "fastest" },
  };
  @state() loadingPromise?: Promise<RoutingResponse>;
  @state() result?: RoutingResponse;
  @state() selectedRoute?: RoutingRoute;
  @state() errorCode?: ApiErrorCode;

  /** Helps to trigger logic only after this instance gets fully initialized */
  #isInitialized = false;

  protected firstUpdated() {
    this.#isInitialized = true;
  }

  #handleConfigurationValid(e: MaptilerRoutingConfiguration.ConfigValidEvent) {
    this.input = e.detail;
  }

  #handleConfigurationInvalid() {
    this.input = undefined;
  }

  #handleRouteTileOuterClick(route: RoutingRoute) {
    this.selectedRoute = route;
  }

  #getApiLanguage(): SimpleLocale {
    let locale: string | string[] = this.locale;
    if (Array.isArray(locale)) {
      locale = locale[locale.length - 1];
    }
    return locale.split(/\W/)[0] as SimpleLocale;
  }

  async #requestRoutes() {
    if (!this.input) {
      this.result = undefined;
      return;
    }

    try {
      const promise = routing.directionsPost({
        locations: this.input.locations,
        profile: this.input.profile,
        response: {
          units: this.distanceUnit,
          language: this.#getApiLanguage(),
          alternates: 2,
        },
        departureTime: this.input.departureTime,
        profileOptions: this.input.carOptions,
      });

      this.loadingPromise = promise;
      const result = await promise;
      if (this.loadingPromise !== promise) return;
      this.result = result;
    } catch (err: unknown) {
      if (err instanceof ServiceError) {
        const res = (await err.res.json()) as { code: string; message: string };
        this.errorCode = res.code as ApiErrorCode;
        console.error("[@maptiler/routing-control] Error when fetching routing results:", res.message);
      } else {
        throw err;
      }
    }
  }

  willUpdate(changedProperties: Map<string, unknown>) {
    if (!this.#isInitialized) return;

    if ((["input", "distanceUnit", "locale"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.input) {
        void this.#requestRoutes();
      } else {
        this.result = undefined;
      }
    }

    if ((["loadingPromise"] satisfies Prop[]).some((prop) => changedProperties.has(prop)) && this.loadingPromise) {
      this.result = undefined;
      this.errorCode = undefined;
    }

    if ((["result"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.result) {
        this.loadingPromise = undefined;
        this.selectedRoute = this.result.route;
      } else {
        this.selectedRoute = undefined;
      }
    }

    if ((["errorCode"] satisfies Prop[]).some((prop) => changedProperties.has(prop)) && this.errorCode) {
      this.loadingPromise = undefined;
    }
  }

  render() {
    /* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-non-null-assertion */
    return html`
      <maptiler-routing-configuration
        .apiKey=${config.apiKey}
        .locale=${this.locale}
        @configvalid=${this.#handleConfigurationValid}
        @configinvalid=${this.#handleConfigurationInvalid}
      ></maptiler-routing-configuration>

      ${this.errorCode
        ? `ERROR ${this.errorCode}`
        : this.result !== undefined
          ? html`
              <maptiler-routing-route-tile
                ?selected=${this.result.route === this.selectedRoute}
                .route=${this.result.route}
                .distanceUnit=${this.distanceUnit}
                .locale=${this.locale}
                .profile=${this.input?.profile}
                .departureTime=${this.input?.departureTime}
                @outerclick=${() => {
                  this.#handleRouteTileOuterClick(this.result!.route);
                }}
                @innerclick=${() => {
                  console.log("SSD clicked on route inner", this.result?.route);
                }}
              ></maptiler-routing-route-tile>
              ${this.result.alternates?.map(
                (route) => html`
                  <maptiler-routing-route-tile
                    ?selected=${route === this.selectedRoute}
                    .route=${route}
                    .distanceUnit=${this.distanceUnit}
                    .locale=${this.locale}
                    .profile=${this.input?.profile}
                    .departureTime=${this.input?.departureTime}
                    @outerclick=${() => {
                      this.#handleRouteTileOuterClick(route);
                    }}
                    @innerclick=${() => {
                      console.log("SSD clicked on route inner", route);
                    }}
                  ></maptiler-routing-route-tile>
                `,
              )}
            `
          : this.loadingPromise
            ? "LOADING"
            : nothing}
    `;
    /* eslint-enable @typescript-eslint/unbound-method, @typescript-eslint/no-non-null-assertion */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-routing-router": MaptilerRoutingRouter;
  }
}
