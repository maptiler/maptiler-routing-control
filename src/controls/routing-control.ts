import { Evented, Marker, type IControl, type Map as SDKMap } from "@maptiler/sdk";
import { name, version } from "../../package.json";
import type { ExtendedLocale, MarkerStyle, Position, Route } from "../types.ts";
import type { MaptilerRoutingControlEventName, MaptilerRoutingControlEventType } from "./routing-control-events.ts";
import type { MaptilerRoutingControlOptions } from "./routing-control-options.ts";

import "../components/router.ts";
import type { MaptilerRoutingRouter } from "../components/router.ts";
const ROUTE_COLOR = "#3170fe";
const MARKER_CONTRAST_COLOR = "#ffffff";
/**
 * Where a marker sits in the stack. The SDK writes a numeric `priority` to the marker element's `z-index`, so
 * this is what keeps the waypoints from covering the ends of the route; it is also the order the collision
 * engine resolves overlaps in, which wants the same answer.
 */
const START_END_MARKER_PRIORITY = 2;
const WAYPOINT_MARKER_PRIORITY = 1;

/**
 * Defaults for the three kinds of marker: the ends of the route stand out, the waypoints in between are the same
 * mark one size down. Each is replaced wholesale by its option, so none of them is merged into a user style.
 */
const START_MARKER_STYLE = {
  shape: "circle",
  size: "s",
  outerColor: ROUTE_COLOR,
  innerColor: MARKER_CONTRAST_COLOR,
  priority: START_END_MARKER_PRIORITY,
} as const satisfies DefaultMarkerStyle;
const END_MARKER_STYLE = {
  shape: "maptiler",
  size: "m",
  outerColor: ROUTE_COLOR,
  innerColor: MARKER_CONTRAST_COLOR,
  priority: START_END_MARKER_PRIORITY,
} as const satisfies DefaultMarkerStyle;
const WAYPOINT_MARKER_STYLE = {
  shape: "circle",
  size: "xs",
  outerColor: ROUTE_COLOR,
  innerColor: MARKER_CONTRAST_COLOR,
  priority: WAYPOINT_MARKER_PRIORITY,
} as const satisfies DefaultMarkerStyle;

/** Marker styling is a construction-time option in the SDK, so changing any of these means building new ones. */
const MARKER_STYLE_OPTIONS = ["startMarkerStyle", "endMarkerStyle", "waypointMarkerStyle"] as const satisfies (keyof MaptilerRoutingControlOptions)[];

/** A built-in style, which always places its marker in the stack - unlike a style coming from the options. */
type DefaultMarkerStyle = MarkerStyle & { priority: number };

/**
 * A style from the options replaces the matching default rather than extending it, with `priority` as the one
 * exception: it decides the stacking order, which is the control's business and not a matter of looks.
 */
function resolveMarkerStyle(style: MarkerStyle | undefined, defaultStyle: DefaultMarkerStyle): MarkerStyle {
  return { ...(style ?? defaultStyle), priority: style?.priority ?? defaultStyle.priority };
}

/**
 * The two `Marker` constructor overloads are mutually exclusive - one takes a ready-made element, the other the
 * built-in shape options - so a style that could be either has to be told apart before it is passed on.
 */
function createMarker(style: MarkerStyle): Marker {
  return style.element ? new Marker(style) : new Marker(style);
}

type Subscription = ReturnType<Evented["on"]>;
type Listener = Parameters<Evented["on"]>[1];

export class MaptilerRoutingControl extends Evented implements IControl {
  #options: MaptilerRoutingControlOptions = {};
  #map?: SDKMap;
  #element?: MaptilerRoutingRouter;
  #container?: HTMLDivElement;

  constructor(options: MaptilerRoutingControlOptions = {}) {
    super();
    this.setOptions(options);
  }

  /** @internal Not to be called directly */
  onAdd(map: SDKMap): HTMLElement {
    this.#map = map;

    this.#map.telemetry.registerModule(name, version);

    const options = this.getOptions();
    const { primaryLanguage, apiKey } = map.getSdkConfig();

    if (options.apiKey === undefined) {
      this.setOptions({ apiKey });
    }

    if (options.locale === undefined && primaryLanguage.code) {
      this.setOptions({ locale: primaryLanguage.code as ExtendedLocale });
    }

    this.#element = map._container.ownerDocument.createElement("maptiler-routing-router");
    this.#setElementOptions();
    this.#addEventListeners();

    this.#container = map._container.ownerDocument.createElement("div");
    this.#container.classList.add("maplibregl-ctrl", "maplibregl-ctrl-group", "maptiler-ctrl-routing");
    this.#container.appendChild(this.#element);

    return this.#container;
  }

  /** @internal Not to be called directly */
  onRemove(): void {
    this.#removeEventListeners();
    this.#removeRouteMarkers();
    this.#element?.remove();
    this.#container?.remove();

    this.#map = undefined;
    this.#element = undefined;
    this.#container = undefined;
  }

  /** Get copy of the control options. */
  getOptions(): MaptilerRoutingControlOptions {
    return { ...this.#options };
  }

  /** Update the control options. */
  setOptions(options: MaptilerRoutingControlOptions) {
    Object.assign(this.#options, options);
    this.#setElementOptions();
  }

  /** Push all applicable options onto underlying element */
  #setElementOptions() {
    if (!this.#element) return;

    const { distanceUnit, locale, profileDisplayMode, profiles } = this.#options;

    if (distanceUnit !== undefined) this.#element.distanceUnit = distanceUnit;
    if (locale !== undefined) this.#element.locale = locale;
    if (profileDisplayMode !== undefined) this.#element.profileDisplayMode = profileDisplayMode;
    if (profiles !== undefined) this.#element.profiles = profiles;
  }

  #routes: Route[] = [];
  #selectedRoute?: Route;
  #startMarker?: Marker;
  #endMarker?: Marker;
  #waypointMarkers: Marker[] = [];

  #elementEventListeners = {
    routeselect: (event: MaptilerRoutingRouter.RouteSelectEvent) => {
      this.#setRoutes(this.#routes, event.detail.route);
      this.#dispatch("routeselect", { route: event.detail.route });
    },
    routeschange: (event: MaptilerRoutingRouter.RoutesChangeEvent) => {
      this.#setRoutes(event.detail.routes, event.detail.routes[0]);
      this.#dispatch("routeschange", { routes: event.detail.routes });
    },
    routesclear: () => {
      this.#setRoutes([], undefined);
      this.#dispatch("routesclear");
    },
  };
  #addEventListeners() {
    if (!this.#element || !this.#map) return;

    for (const [type, listener] of Object.entries(this.#elementEventListeners)) {
      this.#element.addEventListener(type, listener as EventListener);
    }
  }

  #removeEventListeners() {
    if (!this.#element || !this.#map) return;

    for (const [type, listener] of Object.entries(this.#elementEventListeners)) {
      this.#element.removeEventListener(type, listener as EventListener);
    }
  }

  #dispatch<E extends MaptilerRoutingControlEventName>(type: E, detail?: Omit<MaptilerRoutingControlEventType[E], "type" | "target">): this {
    return super.fire(type, detail);
  }

  /** The selection is drawn out of the same set as the alternates, so both are applied together and synced once. */
  #setRoutes(routes: Route[], selectedRoute: Route | undefined) {
    this.#routes = routes;
    this.#selectedRoute = selectedRoute;
    this.#setRouteMarkers(selectedRoute);
  }

  /**
   * Places a marker at each end of the route and one at every waypoint in between. A leg ends where the next one
   * starts, so each leg but the last contributes one waypoint. The coordinates come from the route geometry
   * rather than from the locations the user picked, so the markers sit where the route joins the road network.
   */
  #setRouteMarkers(route?: Route) {
    const legs = route?.legs ?? [];
    const { startMarkerStyle, endMarkerStyle, waypointMarkerStyle } = this.#options;

    this.#startMarker = this.#setMarker(this.#startMarker, resolveMarkerStyle(startMarkerStyle, START_MARKER_STYLE), legs.at(0)?.geometry.at(0));
    this.#endMarker = this.#setMarker(this.#endMarker, resolveMarkerStyle(endMarkerStyle, END_MARKER_STYLE), legs.at(-1)?.geometry.at(-1));

    const waypoints = legs.slice(0, -1).map((leg) => leg.geometry.at(-1));

    for (const marker of this.#waypointMarkers.splice(waypoints.length)) marker.remove();

    this.#waypointMarkers = waypoints
      .map((position, index) => this.#setMarker(this.#waypointMarkers[index], resolveMarkerStyle(waypointMarkerStyle, WAYPOINT_MARKER_STYLE), position))
      .filter((marker) => marker !== undefined);
  }

  #setMarker(marker: Marker | undefined, style: MarkerStyle, position?: Position): Marker | undefined {
    if (!this.#map || !position) {
      marker?.remove();
      return undefined;
    }

    const lngLat: [number, number] = [position[0], position[1]];
    const nextMarker = (marker ?? createMarker(style)).setLngLat(lngLat);

    this.#map.addMarker(nextMarker);

    return nextMarker;
  }

  #removeRouteMarkers() {
    for (const marker of [this.#startMarker, this.#endMarker, ...this.#waypointMarkers]) marker?.remove();

    this.#startMarker = undefined;
    this.#endMarker = undefined;
    this.#waypointMarkers = [];
  }

  // Typed overloads for the control's own events, following the SDK `Map`'s approach: add a narrow overload per
  // event map entry, then keep the inherited signature as a fallback so nothing is lost by overriding.
  override on<T extends MaptilerRoutingControlEventName>(type: T, listener: (event: MaptilerRoutingControlEventType[T]) => void): Subscription;
  override on(type: string, listener: Listener): Subscription;
  override on(type: string, listener: Listener): Subscription {
    return super.on(type, listener);
  }

  override once<T extends MaptilerRoutingControlEventName>(type: T, listener: (event: MaptilerRoutingControlEventType[T]) => void): this;
  override once<T extends MaptilerRoutingControlEventName>(type: T): Promise<MaptilerRoutingControlEventType[T]>;
  override once(type: string, listener?: Listener): this | Promise<unknown>;
  override once(type: string, listener?: Listener): this | Promise<unknown> {
    return listener ? super.once(type, listener) : super.once(type);
  }

  override off<T extends MaptilerRoutingControlEventName>(type: T, listener: (event: MaptilerRoutingControlEventType[T]) => void): this;
  override off(type: string, listener: Listener): this;
  override off(type: string, listener: Listener): this {
    return super.off(type, listener);
  }
}
