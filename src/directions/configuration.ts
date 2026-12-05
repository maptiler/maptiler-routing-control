import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { customElement, property, queryAll, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";

import "@maptiler/geocoding-control/maptilersdk";
import type { Feature, MaptilerGeocoderElement, MaptilerGeocoderEvent } from "@maptiler/geocoding-control/maptilersdk";
import { Map as SDKMap, config } from "@maptiler/sdk";
import { canLocateDevice, isDeviceLocationBlocked, locateDevice } from "../geolocation.js";
import { localeConverter, t, type Translations } from "../i18n/index.js";
import { ALL_PROFILES, normalizeProfiles, profilesConverter } from "../profiles.js";
import type {
  Avoidances,
  BicycleOptions,
  CarOptions,
  Locale,
  Location,
  PedestrianOptions,
  PlaceType,
  Profile,
  ProfileDisplayMode,
  ProfileSelection,
  SimpleLocale,
  TruckOptions,
} from "../types.js";
import styles from "./configuration.css?inline";

import "../components/button-set.js";
import "../components/button.js";
import "../components/departure-time.js";
import "../components/dropdown.js";
import "../components/icons/add-icon.js";
import "../components/icons/caret-icon.js";
import "../components/icons/clear-icon.js";
import "../components/icons/hamburger-icon.js";
import "../components/icons/pin-icon.js";
import "../components/icons/profile-icon.js";
import "../components/icons/trash-can-icon.js";
import "../components/location-options.js";
import type { MyLocationStatus } from "../components/location-options.js";
import "../components/number-input.js";
import "../components/select.js";
import "../components/toggle.js";

const PROFILE_LABEL_KEYS: Record<Profile, keyof Translations> = {
  car: "profileCar",
  truck: "profileTruck",
  bicycle: "profileBicycle",
  pedestrian: "profilePedestrian",
};

function transformInternalLocationsToLocations(locations: InternalLocation[]): Array<Location | undefined> {
  return locations.map(({ lon, lat, name }) => (lon !== undefined && lat !== undefined ? { lon, lat, ...(name === undefined ? {} : { name }) } : undefined));
}

const DEFAULT_INTERNAL_LOCATIONS: InternalLocation[] = [{ id: 1 }, { id: 2 }];

/** The kinds of place looked among - by name, and for what is at a point. */
export const DEFAULT_GEOCODING_TYPES: readonly PlaceType[] = [
  "country",
  "region",
  "subregion",
  "county",
  "municipality",
  "municipal_district",
  "locality",
  "neighbourhood",
  "place",
  "postal_code",
  "address",
  "road",
  "poi",
];
export const DEFAULT_LOCATIONS: Array<Location | undefined> = transformInternalLocationsToLocations(DEFAULT_INTERNAL_LOCATIONS);

export declare namespace MaptilerDirectionsConfiguration {
  export type Config = { locations: Array<Location | undefined>; departureTime?: string } & ProfileSelection;
  export type ValidConfig = { locations: Location[]; departureTime?: string } & ProfileSelection;

  export type ConfigChangeEvent = CustomEvent<Config>;
  export type ConfigValidEvent = CustomEvent<ValidConfig>;
  export type ConfigInvalidEvent = CustomEvent<Config>;
}

type Prop = keyof MaptilerDirectionsConfiguration;
interface InternalLocation extends Partial<Location> {
  id: number;
}

@customElement("maptiler-directions-configuration")
export class MaptilerDirectionsConfiguration extends LitElement {
  /** @internal */
  static styles = css`
    ${unsafeCSS(styles)}
  `;

  @property({ type: String, attribute: "api-key" }) apiKey?: string;
  @property({ type: String }) profile: Profile = "car";
  @property({ type: String, attribute: "profile-display-mode" }) profileDisplayMode: ProfileDisplayMode = "both";
  #profiles: Profile[] = [...ALL_PROFILES];
  @property({ converter: profilesConverter })
  get profiles(): Profile[] {
    return this.#profiles;
  }
  set profiles(value: Profile[]) {
    this.#profiles = normalizeProfiles(value);
  }
  @property({ attribute: false }) carOptions: CarOptions = { mode: "fastest" };
  @property({ attribute: false }) truckOptions: TruckOptions = {
    height: 4.0,
    length: 16.5,
    weight: 40,
    axleLoad: 11.5,
    topSpeed: 90,
  };
  @property({ attribute: false }) bicycleOptions: BicycleOptions = { type: "road", cyclingSpeed: 20 };
  @property({ attribute: false }) pedestrianOptions: PedestrianOptions = { walkingSpeed: 5 };
  // Shared across Car and Truck (the only profiles that support avoidances) rather than tracked per-profile.
  @property({ attribute: false }) avoidances: Avoidances = { tolls: false, highway: false, ferry: false };
  @property({ attribute: false }) departureTime?: Date;
  @property({ converter: localeConverter }) locale?: Locale;
  @property({ attribute: false }) geocodingLanguage?: SimpleLocale;
  @property({ attribute: false }) session?: boolean;
  @property({ attribute: false }) geocodingTypes?: PlaceType[];
  @property({ attribute: false }) reverseGeocodingTypes?: PlaceType[];
  @property({ type: Boolean, attribute: "can-select-from-map" }) canSelectFromMap: boolean = false;

  // locations are identified by a unique id to allow deleting & dragging to be correctly executed in DOM
  @state() locations: InternalLocation[] = DEFAULT_INTERNAL_LOCATIONS;
  #nextLocationId = 3;

  /** The rows of the locations, in the order they are shown, each with its location's id. */
  @queryAll(".location[data-location-id]") private locationRows!: NodeListOf<HTMLElement>;

  // drag & drop properties
  @state() draggingId?: number;
  @state() liveRegionText = "";
  /** The location being written in, if any - its extra options are shown under the field. */
  @state() focusedLocationId?: number;
  /** The location whose found places are on show, which is the room the extra options would take. */
  @state() listedLocationId?: number;
  /** Whether the browser will not say where the device is - to this page, so for every field. */
  @state() deviceLocationBlocked = false;
  /** How asking where the device is goes, until the attention goes back to a field. */
  @state() myLocationProgress?: "finding" | "failed";
  /** The locations whose fields have something written in them - a place picked, or being looked for. */
  @state() writtenLocationIds: ReadonlySet<number> = new Set();

  /**
   * The location a point was asked for - a click on the map, or where the device is - which its field reports
   * back as the coordinates it was handed.
   */
  #awaitingPointId?: number;
  #dragSourceId?: number;
  #dragPointerId?: number;
  #dragStartClientY = 0;
  #dragStepSize = 0;
  #dragSourceIndexAtStart = 0;
  #dragRowEl?: HTMLElement;
  #pendingFirstRects?: Map<number, DOMRect>;
  #pendingKeyboardFocusId?: number;

  /** Helps to trigger logic only after this instance gets fully initialized */
  #isInitialized = false;

  protected firstUpdated() {
    this.#isInitialized = true;
  }

  connectedCallback() {
    super.connectedCallback();
    void this.#checkDeviceLocation();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#stopAwaitingPoint();
  }

  #handleLocationFocusIn(id: number, event: FocusEvent) {
    if (!(event.target as Element).matches(".location-options")) this.#stopAwaitingPoint();
    if (this.focusedLocationId !== id) void this.#checkDeviceLocation();
    this.focusedLocationId = id;
  }

  #handleLocationFocusOut(id: number, event: FocusEvent) {
    const related = event.relatedTarget as Node | null;
    const row = event.currentTarget as HTMLElement;
    if (related && row.contains(related)) return;
    if (this.focusedLocationId === id) this.focusedLocationId = undefined;
  }

  #handleFeaturesShow(id: number, event: Event) {
    this.listedLocationId = id;

    const field = event.currentTarget as HTMLElement;
    this.#getGeocoder(id)?.style.setProperty("--feature-item-animate-width", `${String(field.offsetWidth)}px`);
  }

  #handleFeaturesHide(id: number) {
    if (this.listedLocationId === id) this.listedLocationId = undefined;
  }

  /**
   * The options stand in for the list of places, so they are shown where that list is not - and only under a field
   * with nothing in it yet: they hang over the fields below, and once a place is picked, the next field is what is
   * reached for.
   */
  #hasLocationOptions(id: number) {
    return this.focusedLocationId === id && this.listedLocationId !== id && !this.writtenLocationIds.has(id) && (this.canSelectFromMap || canLocateDevice());
  }

  #setWritten(id: number, isWritten: boolean) {
    if (this.writtenLocationIds.has(id) === isWritten) return;

    const ids = new Set(this.writtenLocationIds);

    if (isWritten) ids.add(id);
    else ids.delete(id);

    this.writtenLocationIds = ids;
  }

  #getMyLocationStatus(): MyLocationStatus {
    if (!canLocateDevice()) return "unavailable";
    return this.deviceLocationBlocked ? "blocked" : (this.myLocationProgress ?? "ready");
  }

  async #checkDeviceLocation() {
    this.deviceLocationBlocked = await isDeviceLocationBlocked();
  }

  #getLocationRow(id: number): HTMLElement | undefined {
    return [...this.locationRows].find((row) => row.dataset.locationId === String(id));
  }

  #getGeocoder(id: number): MaptilerGeocoderElement | undefined {
    return this.#getLocationRow(id)?.querySelector<MaptilerGeocoderElement>("maptiler-geocoder") ?? undefined;
  }

  #handleSelectFromMap(id: number) {
    this.#awaitPoint(id);
    this.focusedLocationId = undefined;

    const geocoder = this.#getGeocoder(id);
    if (geocoder) geocoder.reverseActive = true;
  }

  #handleMyLocation(id: number) {
    this.#awaitPoint(id);
    this.myLocationProgress = "finding";

    locateDevice(
      ({ coords }) => {
        // Unless the attention went back to a field while the device was still finding itself.
        if (this.#awaitingPointId !== id) return;

        this.myLocationProgress = undefined;

        const geocoder = this.#getGeocoder(id);
        geocoder?.submitQuery(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`);
        geocoder?.focus();
      },
      (failure, error) => {
        // Refused for one field is refused for them all, whichever is being written in by now.
        if (failure === "blocked") this.deviceLocationBlocked = true;

        if (this.#awaitingPointId === id) {
          this.#awaitingPointId = undefined;
          this.myLocationProgress = failure === "blocked" ? undefined : "failed";
        }

        console.warn("[@maptiler/routing-control] Could not find where the device is:", error.message);
      },
    );
  }

  #awaitPoint(id: number) {
    this.#stopAwaitingPoint();
    this.#awaitingPointId = id;
  }

  #stopAwaitingPoint() {
    this.myLocationProgress = undefined;
    if (this.#awaitingPointId === undefined) return;

    const geocoder = this.#getGeocoder(this.#awaitingPointId);
    if (geocoder) geocoder.reverseActive = false;
    this.#awaitingPointId = undefined;
  }

  #handleQueryChange(id: number, event: MaptilerGeocoderEvent.QueryChangeEvent) {
    const { query, reverseCoords } = event.detail;

    this.#setWritten(id, query.trim() !== "");

    if (this.#awaitingPointId === id && reverseCoords) {
      this.#awaitingPointId = undefined;
      this.#setLocation(id, { lon: reverseCoords.decimalLongitude, lat: reverseCoords.decimalLatitude });
    } else {
      this.clearLocation(id);
    }
  }

  addLocation() {
    this.locations = [...this.locations.slice(0, -1), { id: this.#nextLocationId++ }, ...this.locations.slice(-1)];
  }

  updateLocation(id: number, feature?: Feature) {
    if (feature === undefined) {
      this.clearLocation(id);
    } else {
      this.#setLocation(id, { lon: feature.center[0], lat: feature.center[1], name: feature.text });
    }
  }

  #setLocation(id: number, location: Location) {
    this.locations = this.locations.map((current) => (current.id === id ? { id, ...location } : current));
  }

  clearLocation(id: number) {
    const location = this.locations.find((location) => location.id === id);
    if (location && "lon" in location && "lat" in location) {
      this.locations = this.locations.map((location) => (location.id === id ? { id } : location));
    }
  }

  removeLocation(id: number) {
    if (this.locations.length > 2) {
      if (this.#awaitingPointId === id) this.#stopAwaitingPoint();
      this.#setWritten(id, false);
      this.locations = this.locations.filter((location) => location.id !== id);
    }
  }

  #moveLocation(id: number, targetIndex: number) {
    const currentIndex = this.locations.findIndex((location) => location.id === id);
    const clampedTargetIndex = Math.max(0, Math.min(targetIndex, this.locations.length - 1));
    if (currentIndex === -1 || currentIndex === clampedTargetIndex) return;

    const next = [...this.locations];
    const [item] = next.splice(currentIndex, 1);
    next.splice(clampedTargetIndex, 0, item);
    this.locations = next;
  }

  #handleDragPointerDown(id: number, event: PointerEvent) {
    if (!event.isPrimary) return;

    const handle = event.currentTarget as HTMLElement;
    const rowEl = handle.closest<HTMLElement>(".location");
    const listEl = rowEl?.parentElement;
    if (!rowEl || !listEl) return;

    const rows = Array.from(listEl.querySelectorAll<HTMLElement>(":scope > .location"));
    const stepSize = rows.length > 1 ? Math.abs(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top) : rowEl.getBoundingClientRect().height;
    if (stepSize <= 0) return;

    event.preventDefault();
    // Listen on window rather than capturing the pointer on the handle itself: reordering the dragged
    // row moves its DOM node to a later sibling position, and at least in some browsers that relocation
    // is implemented as a remove+reinsert rather than a pure move - which silently and irrevocably drops
    // pointer capture (disconnecting an element releases capture per spec), stranding the drag mid-gesture.
    // window is never reordered, so this sidesteps the issue entirely.
    window.addEventListener("pointermove", this.#handleDragPointerMove);
    window.addEventListener("pointerup", this.#handleDragPointerEnd);
    window.addEventListener("pointercancel", this.#handleDragPointerEnd);

    this.#dragSourceId = id;
    this.#dragPointerId = event.pointerId;
    this.#dragStartClientY = event.clientY;
    this.#dragStepSize = stepSize;
    this.#dragSourceIndexAtStart = this.locations.findIndex((location) => location.id === id);
    this.#dragRowEl = rowEl;
    this.draggingId = id;
  }

  #handleDragPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== this.#dragPointerId || this.#dragSourceId === undefined || !this.#dragRowEl) return;

    const deltaY = event.clientY - this.#dragStartClientY;
    const desiredIndex = Math.max(0, Math.min(this.#dragSourceIndexAtStart + Math.round(deltaY / this.#dragStepSize), this.locations.length - 1));
    this.#moveLocation(this.#dragSourceId, desiredIndex);

    // Moving the item within `locations` also relocates its own DOM node to the new flex slot (not just
    // the other rows around it), so the manual transform must subtract out that "free" reflow movement -
    // otherwise it stacks on top and the row overshoots by however far it has already been reordered.
    const currentIndex = this.locations.findIndex((location) => location.id === this.#dragSourceId);
    if (currentIndex === -1) return;
    const reflowOffset = (currentIndex - this.#dragSourceIndexAtStart) * this.#dragStepSize;
    this.#dragRowEl.style.transform = `translateY(${String(deltaY - reflowOffset)}px)`;
  };

  #handleDragPointerEnd = (event: PointerEvent) => {
    if (event.pointerId !== this.#dragPointerId) return;
    // A "pointerup" carries the exact release position, but on a fast drag the browser may not have
    // dispatched a final "pointermove" for that exact spot yet - catch up to it before finalizing,
    // otherwise the row can visually settle a step or two behind where it was actually released.
    if (event.type === "pointerup") {
      this.#handleDragPointerMove(event);
    }
    void this.#endDrag();
  };

  async #endDrag() {
    window.removeEventListener("pointermove", this.#handleDragPointerMove);
    window.removeEventListener("pointerup", this.#handleDragPointerEnd);
    window.removeEventListener("pointercancel", this.#handleDragPointerEnd);

    const rowEl = this.#dragRowEl;
    this.#dragSourceId = undefined;
    this.#dragPointerId = undefined;
    this.#dragRowEl = undefined;

    // The catch-up move above may have just reassigned `locations`, which Lit applies asynchronously.
    // Wait for that reorder to actually land in the DOM before clearing the manual transform, otherwise
    // the row is briefly neither transformed for its old (pending) position nor yet reflowed to its new
    // one - a visible "stuck" flash that only self-corrects once the FLIP animation catches up.
    await this.updateComplete;
    if (rowEl) {
      rowEl.style.transform = "";
    }
    this.draggingId = undefined;
  }

  #handleDragKeyDown(id: number, event: KeyboardEvent) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;

    const currentIndex = this.locations.findIndex((location) => location.id === id);
    if (currentIndex === -1) return;

    const targetIndex = event.key === "ArrowUp" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex > this.locations.length - 1) return;

    event.preventDefault();
    this.#moveLocation(id, targetIndex);
    this.liveRegionText = t("locationMoved", this.locale)
      .replace("{position}", String(targetIndex + 1))
      .replace("{total}", String(this.locations.length));

    // Moving a node to a later DOM position can drop focus to <body> in some browsers even though the
    // same element is reused (not recreated) - re-focus explicitly rather than relying on the move alone.
    this.#pendingKeyboardFocusId = id;
  }

  #captureLocationRects(): Map<number, DOMRect> {
    const rects = new Map<number, DOMRect>();
    this.locationRows.forEach((el) => {
      rects.set(Number(el.dataset.locationId), el.getBoundingClientRect());
    });
    return rects;
  }

  #animateLocationReorder(firstRects: Map<number, DOMRect>) {
    this.locationRows.forEach((el) => {
      const id = Number(el.dataset.locationId);
      if (id === this.draggingId) return;

      const first = firstRects.get(id);
      if (!first) return;

      const deltaY = first.top - el.getBoundingClientRect().top;
      if (deltaY === 0) return;

      el.animate([{ transform: `translateY(${String(deltaY)}px)` }, { transform: "none" }], { duration: 200, easing: "ease" });
    });
  }

  #handleProfileChange(profile: Profile) {
    this.profile = profile;
  }

  #handleDepartureTimeChange(event: CustomEvent<{ value: Date }>) {
    this.departureTime = event.detail.value;
  }

  #getProfileSelection(): ProfileSelection {
    if (this.profile === "truck") return { profile: "truck", profileOptions: { ...this.truckOptions, avoidances: this.avoidances } };
    if (this.profile === "bicycle") return { profile: "bicycle", profileOptions: this.bicycleOptions };
    if (this.profile === "pedestrian") return { profile: "pedestrian", profileOptions: this.pedestrianOptions };
    return { profile: "car", profileOptions: { ...this.carOptions, avoidances: this.avoidances } };
  }

  #handleCarOptionsModeChange(event: CustomEvent<{ value: CarOptions["mode"] }>) {
    this.carOptions = { ...this.carOptions, mode: event.detail.value };
  }

  #handleAvoidanceChange(avoidance: keyof Avoidances) {
    this.avoidances = { ...this.avoidances, [avoidance]: !this.avoidances[avoidance] };
  }

  #handleTruckFieldChange(field: keyof Omit<TruckOptions, "avoidances" | "hazmat">, event: CustomEvent<{ value: number | undefined }>) {
    this.truckOptions = { ...this.truckOptions, [field]: event.detail.value };
  }

  #handleHazmatChange() {
    this.truckOptions = { ...this.truckOptions, hazmat: !this.truckOptions.hazmat };
  }

  #handleBicycleTypeChange(event: CustomEvent<{ value: BicycleOptions["type"] }>) {
    this.bicycleOptions = { ...this.bicycleOptions, type: event.detail.value };
  }

  #handleBicycleSpeedChange(event: CustomEvent<{ value: number | undefined }>) {
    this.bicycleOptions = { ...this.bicycleOptions, cyclingSpeed: event.detail.value };
  }

  #handlePedestrianSpeedChange(event: CustomEvent<{ value: number | undefined }>) {
    this.pedestrianOptions = { ...this.pedestrianOptions, walkingSpeed: event.detail.value };
  }

  #getDepartureTimeAsISOString(date: Date) {
    return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }

  protected willUpdate(changedProperties: Map<Prop, unknown>) {
    if ((["profiles", "profile"] satisfies Prop[]).some((prop) => changedProperties.has(prop)) && !this.profiles.includes(this.profile)) {
      this.profile = this.profiles[0];
    }

    if (!this.#isInitialized) return;

    if (changedProperties.has("locations")) {
      this.#pendingFirstRects = this.#captureLocationRects();
    }

    if (
      (["locations", "profile", "departureTime", "carOptions", "truckOptions", "bicycleOptions", "pedestrianOptions", "avoidances"] satisfies Prop[]).some((prop) =>
        changedProperties.has(prop),
      )
    ) {
      const transformedLocations = transformInternalLocationsToLocations(this.locations);

      this.dispatchEvent(
        new CustomEvent("configchange", {
          detail: {
            locations: transformedLocations,
            departureTime: this.departureTime && this.#getDepartureTimeAsISOString(this.departureTime),
            ...this.#getProfileSelection(),
          },
          bubbles: true,
          composed: true,
        }) satisfies MaptilerDirectionsConfiguration.ConfigChangeEvent,
      );

      if (transformedLocations.every((location) => location !== undefined)) {
        this.dispatchEvent(
          new CustomEvent("configvalid", {
            detail: {
              locations: transformedLocations,
              departureTime: this.departureTime && this.#getDepartureTimeAsISOString(this.departureTime),
              ...this.#getProfileSelection(),
            },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerDirectionsConfiguration.ConfigValidEvent,
        );
      } else if ((changedProperties.get("locations") as typeof this.locations | undefined)?.every(({ lon, lat }) => lon !== undefined && lat !== undefined)) {
        this.dispatchEvent(
          new CustomEvent("configinvalid", {
            detail: {
              locations: transformedLocations,
              departureTime: this.departureTime && this.#getDepartureTimeAsISOString(this.departureTime),
              ...this.#getProfileSelection(),
            },
            bubbles: true,
            composed: true,
          }) satisfies MaptilerDirectionsConfiguration.ConfigInvalidEvent,
        );
      }
    }
  }

  protected updated() {
    if (this.#pendingFirstRects) {
      this.#animateLocationReorder(this.#pendingFirstRects);
      this.#pendingFirstRects = undefined;
    }

    if (this.#pendingKeyboardFocusId !== undefined) {
      const handle = this.#getLocationRow(this.#pendingKeyboardFocusId)?.querySelector<HTMLElement>(".hamburger-icon-button");
      handle?.shadowRoot?.querySelector<HTMLButtonElement>("button")?.focus();
      this.#pendingKeyboardFocusId = undefined;
    }
  }

  protected render(): TemplateResult | symbol {
    /* eslint-disable @typescript-eslint/unbound-method */
    return html`
      <maptiler-routing-button-set class=${classMap({ profile: true, "profile-grid": this.profileDisplayMode === "both" && this.profiles.length === 4 })}>
        ${this.profiles.map(
          (p) => html`
            <maptiler-routing-button
              ?selected=${this.profile === p}
              aria-label=${this.profileDisplayMode === "icon" ? t(PROFILE_LABEL_KEYS[p], this.locale) : nothing}
              @click=${() => {
                this.#handleProfileChange(p);
              }}
            >
              ${this.profileDisplayMode !== "text" ? html`<maptiler-routing-profile-icon .profile=${p} slot="icon-start"></maptiler-routing-profile-icon>` : nothing}
              ${this.profileDisplayMode !== "icon" ? t(PROFILE_LABEL_KEYS[p], this.locale) : nothing}
            </maptiler-routing-button>
          `,
        )}
      </maptiler-routing-button-set>

      <div class="visually-hidden" role="status" aria-live="polite">${this.liveRegionText}</div>

      <div>
        <div class="location-list">
          ${repeat(
            this.locations,
            ({ id }) => id,
            ({ id }, index) => {
              const first = index === 0;
              const last = index === this.locations.length - 1;
              return html`
                <div class=${classMap({ location: true, dragging: id === this.draggingId })} data-location-id=${id}>
                  <maptiler-routing-button
                    plain
                    class="hamburger-icon-button"
                    aria-label=${t("reorderLocation", this.locale)}
                    @pointerdown=${(event: PointerEvent) => {
                      this.#handleDragPointerDown(id, event);
                    }}
                    @keydown=${(event: KeyboardEvent) => {
                      this.#handleDragKeyDown(id, event);
                    }}
                  >
                    <maptiler-routing-hamburger-icon></maptiler-routing-hamburger-icon>
                  </maptiler-routing-button>

                  <div
                    class="location-field"
                    style=${styleMap({ "z-index": 1000 - index })}
                    @focusin=${(event: FocusEvent) => {
                      this.#handleLocationFocusIn(id, event);
                    }}
                    @focusout=${(event: FocusEvent) => {
                      this.#handleLocationFocusOut(id, event);
                    }}
                    @featuresshow=${(event: Event) => {
                      this.#handleFeaturesShow(id, event);
                    }}
                    @featureshide=${() => {
                      this.#handleFeaturesHide(id);
                    }}
                  >
                    <maptiler-geocoder
                      .apiKey=${this.apiKey}
                      class="geocoder"
                      .placeholder=${first ? t("locationPlaceholderFrom", this.locale) : last ? t("locationPlaceholderTo", this.locale) : t("locationPlaceholderStop", this.locale)}
                      .types=${this.geocodingTypes ?? DEFAULT_GEOCODING_TYPES}
                      .reverseGeocodingTypes=${this.reverseGeocodingTypes ?? this.geocodingTypes ?? DEFAULT_GEOCODING_TYPES}
                      .language=${this.geocodingLanguage}
                      .adjustUrl=${(url: URL) => {
                        if (config.session ? this.session !== false : this.session === true) {
                          url.searchParams.append("mtsid", SDKMap.prototype.getMaptilerSessionId());
                        }
                      }}
                      @pick=${(event: MaptilerGeocoderEvent.PickEvent) => {
                        this.updateLocation(id, event.detail.feature);
                      }}
                      @querychange=${(event: MaptilerGeocoderEvent.QueryChangeEvent) => {
                        this.#handleQueryChange(id, event);
                      }}
                      @queryclear=${() => {
                        this.#setWritten(id, false);
                        this.clearLocation(id);
                      }}
                    >
                      <maptiler-routing-pin-icon slot="search-icon" .type=${last ? "pin" : "circle"}></maptiler-routing-pin-icon>
                      <maptiler-routing-clear-icon slot="clear-icon"></maptiler-routing-clear-icon>
                    </maptiler-geocoder>

                    ${this.#hasLocationOptions(id)
                      ? html`
                          <maptiler-routing-location-options
                            class="location-options"
                            tabindex="-1"
                            .locale=${this.locale}
                            .myLocation=${this.#getMyLocationStatus()}
                            .canSelectFromMap=${this.canSelectFromMap}
                            @mylocation=${() => {
                              this.#handleMyLocation(id);
                            }}
                            @selectfrommap=${() => {
                              this.#handleSelectFromMap(id);
                            }}
                          ></maptiler-routing-location-options>
                        `
                      : nothing}
                  </div>

                  <maptiler-routing-button
                    plain
                    ?disabled=${first || last}
                    aria-label=${t("deleteLocation", this.locale)}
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
        ${this.profile === "car"
          ? html`
              <maptiler-routing-select
                .options=${[
                  { label: t("modeFastest", this.locale), value: "fastest" satisfies CarOptions["mode"] },
                  { label: t("modeShortest", this.locale), value: "shortest" satisfies CarOptions["mode"] },
                  { label: t("modeBalanced", this.locale), value: "balanced" satisfies CarOptions["mode"] },
                ]}
                .value=${this.carOptions.mode}
                @change=${this.#handleCarOptionsModeChange}
              ></maptiler-routing-select>
            `
          : nothing}
        ${this.profile === "bicycle"
          ? html`
              <maptiler-routing-select
                .options=${[
                  { label: t("bicycleTypeRoad", this.locale), value: "road" satisfies BicycleOptions["type"] },
                  { label: t("bicycleTypeGravel", this.locale), value: "gravel" satisfies BicycleOptions["type"] },
                  { label: t("bicycleTypeMountain", this.locale), value: "mountain" satisfies BicycleOptions["type"] },
                  { label: t("bicycleTypeCity", this.locale), value: "city" satisfies BicycleOptions["type"] },
                ]}
                .value=${this.bicycleOptions.type}
                @change=${this.#handleBicycleTypeChange}
              ></maptiler-routing-select>
            `
          : nothing}

        <maptiler-routing-departure-time .departureTime=${this.departureTime} .locale=${this.locale} @change=${this.#handleDepartureTimeChange}></maptiler-routing-departure-time>

        ${this.profile === "truck"
          ? html`
              <maptiler-routing-dropdown label=${t("truckOptions", this.locale)}>
                <div class="option">
                  <div class="option-label">${t("truckHeight", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.truckOptions.height}
                    unit="m"
                    .min=${0}
                    .step=${0.1}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handleTruckFieldChange("height", event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div class="option">
                  <div class="option-label">${t("truckLength", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.truckOptions.length}
                    unit="m"
                    .min=${0}
                    .step=${0.1}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handleTruckFieldChange("length", event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div class="option">
                  <div class="option-label">${t("truckWeight", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.truckOptions.weight}
                    unit="t"
                    .min=${0}
                    .step=${0.5}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handleTruckFieldChange("weight", event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div class="option">
                  <div class="option-label">${t("truckAxleLoad", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.truckOptions.axleLoad}
                    unit="t"
                    .min=${0}
                    .step=${0.1}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handleTruckFieldChange("axleLoad", event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div class="option">
                  <div class="option-label">${t("truckMaxSpeed", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.truckOptions.topSpeed}
                    unit="km/h"
                    .min=${0}
                    .step=${1}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handleTruckFieldChange("topSpeed", event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div
                  class="option"
                  tabindex="-1"
                  @click=${() => {
                    this.#handleHazmatChange();
                  }}
                >
                  <div class="option-label">${t("truckHazmat", this.locale)}</div>
                  <maptiler-routing-toggle
                    class="option-input"
                    ?checked=${this.truckOptions.hazmat}
                    @change=${() => {
                      this.#handleHazmatChange();
                    }}
                  ></maptiler-routing-toggle>
                </div>
              </maptiler-routing-dropdown>
            `
          : nothing}
        ${this.profile === "bicycle"
          ? html`
              <maptiler-routing-dropdown label=${t("bicycleOptions", this.locale)}>
                <div class="option">
                  <div class="option-label">${t("bicycleSpeed", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.bicycleOptions.cyclingSpeed}
                    unit="km/h"
                    .min=${0}
                    .step=${1}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handleBicycleSpeedChange(event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div class="option-note">
                  <div class="option-note-content">${t("bicycleSpeedNote", this.locale)}</div>
                </div>
              </maptiler-routing-dropdown>
            `
          : nothing}
        ${this.profile === "pedestrian"
          ? html`
              <maptiler-routing-dropdown label=${t("walkingOptions", this.locale)}>
                <div class="option">
                  <div class="option-label">${t("pedestrianSpeed", this.locale)}</div>
                  <maptiler-routing-number-input
                    class="option-input"
                    .value=${this.pedestrianOptions.walkingSpeed}
                    unit="km/h"
                    .min=${0}
                    .step=${1}
                    @change=${(event: CustomEvent<{ value: number | undefined }>) => {
                      this.#handlePedestrianSpeedChange(event);
                    }}
                  ></maptiler-routing-number-input>
                </div>
                <div class="option-note">
                  <div class="option-note-content">${t("pedestrianSpeedNote", this.locale)}</div>
                </div>
              </maptiler-routing-dropdown>
            `
          : nothing}
        ${this.profile === "car" || this.profile === "truck"
          ? html`
              <maptiler-routing-dropdown label=${t("avoid", this.locale)}>
                <div
                  class="option"
                  tabindex="-1"
                  @click=${() => {
                    this.#handleAvoidanceChange("tolls");
                  }}
                >
                  <div class="option-label">${t("avoidTolls", this.locale)}</div>
                  <maptiler-routing-toggle
                    class="option-input"
                    ?checked=${this.avoidances.tolls}
                    @change=${() => {
                      this.#handleAvoidanceChange("tolls");
                    }}
                  ></maptiler-routing-toggle>
                </div>
                <div
                  class="option"
                  tabindex="-1"
                  @click=${() => {
                    this.#handleAvoidanceChange("highway");
                  }}
                >
                  <div class="option-label">${t("avoidHighways", this.locale)}</div>
                  <maptiler-routing-toggle
                    class="option-input"
                    ?checked=${this.avoidances.highway}
                    @change=${() => {
                      this.#handleAvoidanceChange("highway");
                    }}
                  ></maptiler-routing-toggle>
                </div>
                <div
                  class="option"
                  tabindex="-1"
                  @click=${() => {
                    this.#handleAvoidanceChange("ferry");
                  }}
                >
                  <div class="option-label">${t("avoidFerries", this.locale)}</div>
                  <maptiler-routing-toggle
                    class="option-input"
                    ?checked=${this.avoidances.ferry}
                    @change=${() => {
                      this.#handleAvoidanceChange("ferry");
                    }}
                  ></maptiler-routing-toggle>
                </div>
              </maptiler-routing-dropdown>
            `
          : nothing}
      </div>
    `;
    /* eslint-enable @typescript-eslint/unbound-method */
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "maptiler-directions-configuration": MaptilerDirectionsConfiguration;
  }
}
