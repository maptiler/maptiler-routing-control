import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { cache } from "lit/directives/cache.js";

import { ServiceError, config, routing, type RoutingResponse, type RoutingRoute } from "@maptiler/sdk";
import { DEFAULT_LOCALE, localeConverter, resolveDistanceUnit, resolveLocale, t } from "../i18n/index.js";
import { ALL_PROFILES, normalizeProfiles, profilesConverter } from "../profiles.js";
import type { ApiErrorCode, DistanceUnit, Locale, Location, PlaceType, Profile, ProfileDisplayMode, SimpleLocale } from "../types.js";
import styles from "./directions.css?inline";
import type { CreatePdf, RouteRequest } from "./types.js";

import "../components/error.js";
import "../components/skeleton.js";
import "./configuration.js";
import { DEFAULT_LOCATIONS, type MaptilerDirectionsConfiguration } from "./configuration.js";
import "./route-detail.js";
import "./route-tile.js";

export declare namespace MaptilerDirectionsElement {
  export interface RoutesChange {
    /** Every route found, the main one first, followed by any alternates. */
    routes: RoutingRoute[];
  }

  export interface LocationsChange {
    /** The places to visit, in order. An entry is `undefined` while its place has not been picked yet. */
    locations: Array<Location | undefined>;
  }

  export interface RouteSelect {
    /** The route that is now selected. */
    route: RoutingRoute;
  }

  export interface RoutesRequest {
    /** What is asked of the Routing API. */
    request: RouteRequest;
  }

  export interface RoutesError {
    /** What went wrong, as the API says - or `MT_NETWORK_ERROR` where nothing answered at all. */
    code: ApiErrorCode;
    /** The API's own words on it. */
    message?: string;
  }

  export interface RouteDetailOpen {
    /** The route whose detail is shown. */
    route: RoutingRoute;
  }

  export type LocationsChangeEvent = CustomEvent<LocationsChange>;
  export type RoutesChangeEvent = CustomEvent<RoutesChange>;
  export type RoutesClearEvent = CustomEvent<void>;
  export type RouteSelectEvent = CustomEvent<RouteSelect>;
  export type RoutesRequestEvent = CustomEvent<RoutesRequest>;
  export type RoutesErrorEvent = CustomEvent<RoutesError>;
  export type RouteDetailOpenEvent = CustomEvent<RouteDetailOpen>;
  export type RouteDetailCloseEvent = CustomEvent<void>;
}

/**
 * What a route is called - the places it runs between, which is what a list of saved routes is read by. Only
 * where both ends were picked by name: a place given as bare coordinates has nothing it is called.
 */
function getRouteName(locations: Array<Location | undefined>): string | undefined {
  const from = locations.at(0)?.name;
  const to = locations.at(-1)?.name;

  return from && to ? `${from} – ${to}` : undefined;
}

type Prop = keyof MaptilerDirectionsElement;

@customElement("maptiler-directions")
export class MaptilerDirectionsElement extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  #distanceUnit?: DistanceUnit;
  @property({ type: String, attribute: "distance-unit" })
  get distanceUnit(): DistanceUnit {
    return this.#distanceUnit ?? resolveDistanceUnit(this.locale);
  }
  set distanceUnit(value: DistanceUnit | undefined) {
    this.#distanceUnit = value;
  }
  @property({ converter: localeConverter }) locale: Locale = DEFAULT_LOCALE;
  @property({ type: String, attribute: "profile-display-mode" }) profileDisplayMode: ProfileDisplayMode = "both";
  #profiles: Profile[] = [...ALL_PROFILES];
  @property({ converter: profilesConverter })
  get profiles(): Profile[] {
    return this.#profiles;
  }
  set profiles(value: Profile[]) {
    this.#profiles = normalizeProfiles(value);
  }
  @property({ attribute: false }) createPdf?: CreatePdf;

  /** The MapTiler API key places and routes are looked for with - where none is given, the SDK's `config.apiKey`. */
  @property({ type: String, attribute: "api-key" }) apiKey?: string;
  /**
   * Whether places and routes are looked for with the MapTiler session ID, for session-based billing - where
   * this does not say, as the SDK's `config.session` does.
   */
  @property({ attribute: false }) session?: boolean;
  @property({ attribute: false }) geocodingTypes?: PlaceType[];
  @property({ attribute: false }) reverseGeocodingTypes?: PlaceType[];

  @property({ type: Boolean, attribute: "can-select-from-map" }) canSelectFromMap: boolean = false;

  @state() input?: MaptilerDirectionsConfiguration.ValidConfig = {
    profile: "car",
    locations: [],
    profileOptions: { mode: "fastest" },
  };
  @state() abortController?: AbortController;
  @state() result?: RoutingResponse;
  @state() routeName?: string;
  @state() selectedRoute?: RoutingRoute;
  @state() showDetail: boolean = false;
  @state() errorCode?: ApiErrorCode;

  /** Every route found, the main one first */
  get routes(): RoutingRoute[] {
    return this.result ? [this.result.route, ...(this.result.alternates ?? [])] : [];
  }

  get #apiLanguage(): SimpleLocale {
    return resolveLocale(this.locale);
  }

  get #isLoading(): boolean {
    return this.abortController !== undefined;
  }

  /** Helps to trigger logic only after this instance gets fully initialized */
  #isInitialized = false;

  protected firstUpdated() {
    this.#isInitialized = true;
  }

  /**
   * Selects one of the routes found, named either by the route itself or by its position in `routes`. Anything
   * that names none of them - an index out of range, a route from elsewhere - leaves nothing selected.
   *
   * A selection made here is reported as `routeselect`, the same as one made by a click on the results.
   */
  selectRoute(routeOrIndex: RoutingRoute | number) {
    if (typeof routeOrIndex === "number") {
      this.selectedRoute = this.routes[routeOrIndex];
    } else {
      this.selectedRoute = this.routes.includes(routeOrIndex) ? routeOrIndex : undefined;
    }

    this.showDetail = false;
  }

  /** The places as they were last reported, to tell a change of them from a change of something else. */
  #lastLocations: Array<Location | undefined> = DEFAULT_LOCATIONS;

  #handleConfigurationChange(e: MaptilerDirectionsConfiguration.ConfigChangeEvent) {
    const previousLocations = this.#lastLocations;
    this.#lastLocations = e.detail.locations;
    this.routeName = getRouteName(e.detail.locations);

    const hasSameLocations =
      e.detail.locations.length === previousLocations.length &&
      e.detail.locations.every((location, index) => location?.lon === previousLocations[index]?.lon && location?.lat === previousLocations[index]?.lat);
    if (hasSameLocations) return;

    this.dispatchEvent(
      new CustomEvent("locationschange", {
        detail: { locations: e.detail.locations },
        bubbles: true,
        composed: true,
      }) satisfies MaptilerDirectionsElement.LocationsChangeEvent,
    );
  }

  #handleConfigurationValid(e: MaptilerDirectionsConfiguration.ConfigValidEvent) {
    this.input = e.detail;
  }

  #handleConfigurationInvalid() {
    this.input = undefined;
  }

  #handleRouteTileOuterClick(route: RoutingRoute) {
    this.selectedRoute = route;
  }

  #handleRouteTileInnerClick(route: RoutingRoute) {
    this.selectedRoute = route;
    this.showDetail = true;
  }

  async #requestRoutes() {
    if (!this.input) {
      this.result = undefined;
      return;
    }

    try {
      this.abortController?.abort();
      this.abortController = new AbortController();

      const request: RouteRequest = {
        ...this.input,
        response: {
          units: this.distanceUnit,
          language: this.#apiLanguage,
          alternates: 2,
        },
      };

      this.dispatchEvent(new CustomEvent("routesrequest", { detail: { request }, bubbles: true, composed: true }) satisfies MaptilerDirectionsElement.RoutesRequestEvent);

      this.result = await routing.directionsPost(request, {
        apiKey: this.apiKey,
        session: this.session,
        fetchExtras: {
          signal: this.abortController.signal,
        },
      });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // ignore
      } else if (err instanceof ServiceError) {
        const res = (await err.res.json()) as { code: string; message: string };
        this.errorCode = res.code as ApiErrorCode;
        this.#dispatchRoutesError(this.errorCode, res.message);
        console.error("[@maptiler/routing-control] Error when fetching routing results:", res.code, res.message);
      } else if (err instanceof TypeError) {
        this.errorCode = "MT_NETWORK_ERROR";
        this.#dispatchRoutesError(this.errorCode, err.message);
        console.error("[@maptiler/routing-control] Network error when fetching routing results");
      } else {
        throw err;
      }
    }
  }

  #dispatchRoutesError(code: ApiErrorCode, message?: string) {
    this.dispatchEvent(new CustomEvent("routeserror", { detail: { code, message }, bubbles: true, composed: true }) satisfies MaptilerDirectionsElement.RoutesErrorEvent);
  }

  protected willUpdate(changedProperties: Map<Prop, unknown>) {
    if (!this.#isInitialized) return;

    if ((["input", "distanceUnit", "locale"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.input && this.input.locations.length >= 2) {
        void this.#requestRoutes();
      } else {
        this.result = undefined;
      }
    }

    if ((["abortController"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.abortController) {
        this.result = undefined;
        this.errorCode = undefined;
      }
    }

    if ((["result"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.result) {
        this.abortController = undefined;
        this.selectedRoute = this.result.route;

        this.dispatchEvent(
          new CustomEvent("routeschange", {
            detail: { routes: this.routes },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerDirectionsElement.RoutesChangeEvent,
        );
      } else {
        this.selectedRoute = undefined;
        this.showDetail = false;

        this.dispatchEvent(new CustomEvent("routesclear", { bubbles: true, composed: true }) satisfies MaptilerDirectionsElement.RoutesClearEvent);
      }
    }

    if ((["errorCode"] satisfies Prop[]).some((prop) => changedProperties.has(prop)) && this.errorCode) {
      this.abortController = undefined;
    }

    if ((["selectedRoute"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.selectedRoute) {
        this.dispatchEvent(
          new CustomEvent("routeselect", {
            detail: { route: this.selectedRoute },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerDirectionsElement.RouteSelectEvent,
        );
      } else {
        // Covered by `routesclear` above
      }
    }

    if ((["showDetail"] satisfies Prop[]).some((prop) => changedProperties.has(prop))) {
      if (this.showDetail && this.selectedRoute) {
        this.dispatchEvent(
          new CustomEvent("routedetailopen", {
            detail: { route: this.selectedRoute },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerDirectionsElement.RouteDetailOpenEvent,
        );
      } else if (!this.showDetail) {
        this.dispatchEvent(new CustomEvent("routedetailclose", { bubbles: true, composed: true }) satisfies MaptilerDirectionsElement.RouteDetailCloseEvent);
      }
    }
  }

  protected render(): TemplateResult | symbol {
    /* eslint-disable @typescript-eslint/unbound-method */
    return html`${cache(
      this.showDetail
        ? html`
            <maptiler-directions-route-detail
              .route=${this.selectedRoute}
              .name=${this.routeName}
              .createPdf=${this.createPdf}
              .distanceUnit=${this.distanceUnit}
              .locale=${this.locale}
              @back=${() => {
                this.showDetail = false;
              }}
            ></maptiler-directions-route-detail>
          `
        : html`
            <maptiler-directions-configuration
              .apiKey=${this.apiKey ?? config.apiKey}
              .session=${this.session}
              .geocodingTypes=${this.geocodingTypes}
              .reverseGeocodingTypes=${this.reverseGeocodingTypes}
              .locale=${this.locale}
              .geocodingLanguage=${this.#apiLanguage}
              .profileDisplayMode=${this.profileDisplayMode}
              .profiles=${this.profiles}
              .canSelectFromMap=${this.canSelectFromMap}
              @configchange=${this.#handleConfigurationChange}
              @configvalid=${this.#handleConfigurationValid}
              @configinvalid=${this.#handleConfigurationInvalid}
            ></maptiler-directions-configuration>

            <div class="visually-hidden" role="status" aria-live="polite">${this.#isLoading ? t("loading", this.locale) : ""}</div>

            ${this.errorCode
              ? html`<maptiler-routing-error .code=${this.errorCode} .locale=${this.locale}></maptiler-routing-error>`
              : this.routes.length > 0
                ? this.routes.map(
                    (route) => html`
                      <maptiler-directions-route-tile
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
                          this.#handleRouteTileInnerClick(route);
                        }}
                      ></maptiler-directions-route-tile>
                    `,
                  )
                : this.#isLoading
                  ? html`
                      ${[0, 1, 2].map(
                        () => html`
                          <maptiler-routing-skeleton
                            class="route-tile-skeleton ${this.input?.profile === "car" || this.input?.profile === "truck" ? "with-notes" : ""}"
                          ></maptiler-routing-skeleton>
                        `,
                      )}
                    `
                  : nothing}
          `,
    )}`;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-directions": MaptilerDirectionsElement;
  }
}
