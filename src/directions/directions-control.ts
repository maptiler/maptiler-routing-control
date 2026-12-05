import type { MaptilerGeocoderElement, MaptilerGeocoderEvent } from "@maptiler/geocoding-control/maptilersdk";
import {
  Evented,
  getAdaptiveColorsForStyle,
  helpers,
  Marker,
  type CollisionBehaviour,
  type GeoJSONSource,
  type IControl,
  type LngLatLike,
  type MapMouseEvent,
  type Map as SDKMap,
} from "@maptiler/sdk";
import { name, version } from "../../package.json";
import { formatDuration } from "../format.js";
import { DEFAULT_LOCALE, t } from "../i18n/index.js";
import { ALL_PROFILES } from "../profiles.js";
import type { ExtendedLocale, Location, MarkerStyle } from "../types.js";
import type { MaptilerDirectionsControlEventName, MaptilerDirectionsControlEventType } from "./directions-control-events.js";
import type { MaptilerDirectionsControlOptions } from "./directions-control-options.js";
import { getLabelPositions } from "./label-position.js";
import type { Route } from "./types.js";

import "../components/icons/toggle-icon.js";
import type { MaptilerRoutingToggleIconElement } from "../components/icons/toggle-icon.js";
import "./directions.js";
import type { MaptilerDirectionsElement } from "./directions.js";
import "./route-label.js";

/**
 * The alternates are a separate source and layer rather than one source styled per feature, because the polyline
 * helper takes plain style values and cannot express a data-driven colour. They are also created first, so the
 * selected route always draws on top without any `beforeId` juggling.
 */
const ALTERNATES_SOURCE_ID = "maptiler-routing-alternates";
const ALTERNATES_LAYER_ID = "maptiler-routing-alternates-line";
const ROUTE_SOURCE_ID = "maptiler-routing-route";
const ROUTE_LAYER_ID = "maptiler-routing-route-line";

/**
 * A drawn line is a thin thing to hit, so the alternates get a second, much wider line that is never seen and
 * takes the clicks instead. Only `visibility` and the zoom range keep a layer out of a hit test - what a line
 * is tested against is its `line-width`, with opacity playing no part - so the layer can be fully transparent.
 */
const ALTERNATES_HIT_LAYER_ID = "maptiler-routing-alternates-hit";
const ALTERNATES_HIT_LINE_WIDTH = 20;

/** Where a drawn line sits in `#routes`, carried on the feature so that a click on it finds its way back. */
const ROUTE_INDEX_PROPERTY = "routeIndex";

const ALTERNATE_COLOR_PROPERTY = "--mt-routing-color-background-accent-muted";
const FALLBACK_COLORS = getAdaptiveColorsForStyle("");

const ROUTE_LINE_STYLE = {
  lineWidth: 5,
  lineCap: "round",
  outline: true,
  outlineWidth: 1.5,
} as const;

const ALTERNATE_LINE_STYLE = {
  lineWidth: 4,
  lineOpacity: 0.7,
  lineCap: "round",
  outline: true,
  outlineWidth: 1,
} as const;

/**
 * Where each thing the control puts on the map sits in the stack, highest on top. The SDK writes a numeric
 * `priority` to the marker element's `z-index`, so this is what keeps a waypoint or a label from covering the
 * ends of the route; it is also the order the collision engine resolves overlaps in, which wants the same answer.
 */
const START_END_MARKER_PRIORITY = 4;
const WAYPOINT_MARKER_PRIORITY = 3;
const SELECTED_LABEL_PRIORITY = 2;
const ALTERNATE_LABEL_PRIORITY = 1;

/**
 * The chosen route's label is always shown, and so keeps its place for the others to give way to; were it to give
 * way to a marker itself, it would leave its place to an alternate's - that is how the map settles who gives way.
 */
function getLabelCollisionBehaviour(isSelected: boolean): CollisionBehaviour {
  return isSelected ? "always-show" : "hide-by-priority";
}

/**
 * Defaults for the three kinds of marker: the ends of the route stand out, the waypoints in between are the same
 * mark one size down. No colours, deliberately - left unset, the SDK takes them from the map style and takes
 * them again whenever the style changes. Each is replaced wholesale by its option, so none of them is merged
 * into a user style.
 */
const START_MARKER_STYLE = {
  shape: "circle",
  size: "s",
  priority: START_END_MARKER_PRIORITY,
} as const satisfies DefaultMarkerStyle;
const END_MARKER_STYLE = {
  shape: "maptiler",
  size: "m",
  priority: START_END_MARKER_PRIORITY,
} as const satisfies DefaultMarkerStyle;
const WAYPOINT_MARKER_STYLE = {
  shape: "circle",
  size: "xs",
  priority: WAYPOINT_MARKER_PRIORITY,
} as const satisfies DefaultMarkerStyle;

/** Marker styling is a construction-time option in the SDK, so changing any of these means building new ones. */
const MARKER_STYLE_OPTIONS = ["startMarkerStyle", "endMarkerStyle", "waypointMarkerStyle"] as const satisfies (keyof MaptilerDirectionsControlOptions)[];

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

/**
 * What a listener bound to a layer is handed. The SDK re-exports `MapMouseEvent` but not MapLibre's layer event
 * type, and `maplibre-gl` is only a transitive dependency here, so the `features` the delegate adds to the event
 * are spelled out instead.
 */
type LayerMouseEvent = MapMouseEvent & { features?: { properties: Record<string, unknown> }[] };

/** Classes the stylesheet lays the panel out with - see `style.css`, which a page is expected to load. */
const LAYOUT_CLASS = "maptiler-routing-layout";
const MAP_CLASS = "maptiler-routing-layout-map";
const PANEL_CLASS = "maptiler-routing-panel";
const COLLAPSED_CLASS = "maptiler-routing-panel-collapsed";

/** Panels are told apart so that a toggle can point at the one it opens, however many maps a page has. */
let nextPanelId = 1;

type Subscription = ReturnType<Evented["on"]>;
type Listener = Parameters<Evented["on"]>[1];

export class MaptilerDirectionsControl extends Evented implements IControl {
  #options: MaptilerDirectionsControlOptions = {};
  #map?: SDKMap;
  #element?: MaptilerDirectionsElement;
  #container?: HTMLElement;
  #panel?: HTMLDivElement;
  #toggleButton?: HTMLButtonElement;
  #toggleButtonIcon?: MaptilerRoutingToggleIconElement;
  #isCollapsed = false;
  get #styleColors() {
    return this.#map?.getAdaptiveColorsForCurrentStyle() ?? FALLBACK_COLORS;
  }
  get #alternateColor(): string {
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    return (this.#element && getComputedStyle(this.#element).getPropertyValue(ALTERNATE_COLOR_PROPERTY).trim()) || this.#styleColors.innerColor;
  }

  constructor(options: MaptilerDirectionsControlOptions = {}) {
    super();
    this.setOptions(options);
  }

  /** @internal Not to be called directly */
  onAdd(map: SDKMap): HTMLElement {
    this.#map = map;

    this.#map.telemetry.registerModule(name, version);

    if (!customElements.get("maptiler-geocoder")) {
      // only UMD can reach this, other builds always have it or fail earlier when importing
      console.warn(
        "[@maptiler/routing-control] MapTiler Geocoding control is not loaded, so places cannot be searched for. Load the maptilersdk.umd.js build of MapTiler Geocoding control (v4) before adding the directions control to the map.",
      );
    }

    const options = this.getOptions();
    const { primaryLanguage, apiKey } = map.getSdkConfig();

    if (options.apiKey === undefined) {
      this.setOptions({ apiKey });
    }

    if (options.locale === undefined && primaryLanguage.code) {
      this.setOptions({ locale: primaryLanguage.code as ExtendedLocale });
    }

    const mapContainer = this.#map.getContainer();
    const ownerDocument = mapContainer.ownerDocument;
    this.#element = ownerDocument.createElement("maptiler-directions");
    this.#element.canSelectFromMap = true;
    this.#setElementOptions();
    this.#addEventListeners();

    if (options.placement === "control") {
      this.#container = ownerDocument.createElement("div");
      this.#container.classList.add("maplibregl-ctrl", "maplibregl-ctrl-group", "maptiler-ctrl-routing");
      this.#container.appendChild(this.#element);
    } else if (options.placement === "element") {
      options.target.appendChild(this.#element);

      // empty div to show nothing in map control space
      this.#container = ownerDocument.createElement("div");
    } else {
      const side = options.side ?? "right";
      const collapsible = options.collapsible ?? true;
      const mapContainerParent = mapContainer.parentElement ?? mapContainer;

      this.#panel = ownerDocument.createElement("div");
      this.#panel.id = `${PANEL_CLASS}-${String(nextPanelId++)}`;
      this.#panel.classList.add(PANEL_CLASS);
      this.#panel.tabIndex = -1;
      this.#panel.appendChild(this.#element);

      mapContainerParent.classList.add(LAYOUT_CLASS, `${LAYOUT_CLASS}-${side}`);
      mapContainer.classList.add(MAP_CLASS);

      if (side === "left") {
        mapContainerParent.insertBefore(this.#panel, mapContainer);
      } else {
        mapContainer.after(this.#panel);
      }

      if (collapsible) {
        this.#toggleButton = ownerDocument.createElement("button");
        this.#toggleButton.type = "button";
        this.#toggleButton.classList.add("maptiler-routing-toggle-button");
        this.#toggleButton.setAttribute("aria-controls", this.#panel.id);
        this.#toggleButtonIcon = ownerDocument.createElement("maptiler-routing-toggle-icon");
        this.#toggleButton.appendChild(this.#toggleButtonIcon);
        this.#toggleButton.addEventListener("click", () => {
          this.#setCollapsed(!this.#isCollapsed);
          if (this.#isCollapsed) this.#toggleButton?.focus();
          else this.#panel?.focus();
        });

        this.#container = ownerDocument.createElement("div");
        this.#container.classList.add("maplibregl-ctrl", "maplibregl-ctrl-group", "maptiler-routing-toggle");
        this.#container.appendChild(this.#toggleButton);

        this.#setCollapsed(true);
        this.#syncToggle();
      } else {
        // empty div to show nothing in map control space
        this.#container = ownerDocument.createElement("div");
      }
    }

    return this.#container;
  }

  /** @internal Not to be called directly */
  onRemove(): void {
    this.#removeEventListeners();
    this.#removeLocationMarkers();
    this.#removeRouteLabels();
    this.#removeRouteLines();
    this.#element?.remove();
    this.#container?.remove();
    this.#panel?.remove();

    const mapContainer = this.#map?.getContainer();

    mapContainer?.classList.remove(MAP_CLASS);
    mapContainer?.parentElement?.classList.remove(LAYOUT_CLASS, `${LAYOUT_CLASS}-left`, `${LAYOUT_CLASS}-right`);

    this.#map = undefined;
    this.#element = undefined;
    this.#container = undefined;
    this.#panel = undefined;
    this.#toggleButton = undefined;
  }

  #setCollapsed(collapsed: boolean) {
    this.#isCollapsed = collapsed;

    if (this.#panel) {
      this.#panel.classList.toggle(COLLAPSED_CLASS, collapsed);
      // Out of the tab order and out of the reading order while it is not there to be read.
      this.#panel.inert = collapsed;
    }

    this.#syncToggle();
  }

  /** The button says what pressing it would do, which is the opposite of what the panel is doing now. */
  #syncToggle() {
    if (!this.#toggleButton) return;

    const label = t(this.#isCollapsed ? "showDirections" : "hideDirections", this.#element?.locale);

    this.#toggleButton.setAttribute("aria-expanded", String(!this.#isCollapsed));
    this.#toggleButton.setAttribute("aria-label", label);
    this.#toggleButton.title = label;

    if (this.#toggleButtonIcon) {
      this.#toggleButtonIcon.collapsed = this.#isCollapsed;
    }
  }

  /** Get copy of the control options. */
  getOptions(): MaptilerDirectionsControlOptions {
    return { ...this.#options };
  }

  /** Update the control options. */
  setOptions(options: MaptilerDirectionsControlOptions) {
    Object.assign(this.#options, options);
    this.#setElementOptions();
    this.#syncToggle();

    if (MARKER_STYLE_OPTIONS.some((option) => option in options)) {
      this.#removeLocationMarkers();
      this.#setLocationMarkers(this.#locations);
    }
  }

  /** Push all applicable options onto underlying element */
  #setElementOptions() {
    if (!this.#element) return;

    const { apiKey, session, geocodingTypes, reverseGeocodingTypes, distanceUnit, locale, profileDisplayMode, profiles, createPdf } = this.#options;

    this.#element.apiKey = apiKey;
    this.#element.session = session;
    this.#element.geocodingTypes = geocodingTypes;
    this.#element.reverseGeocodingTypes = reverseGeocodingTypes;
    this.#element.distanceUnit = distanceUnit;
    this.#element.locale = locale ?? (this.#map?.getSdkConfig().primaryLanguage.code as ExtendedLocale | null | undefined) ?? DEFAULT_LOCALE;
    this.#element.profileDisplayMode = profileDisplayMode ?? "both";
    this.#element.profiles = profiles ?? [...ALL_PROFILES];
    this.#element.createPdf = createPdf;
  }

  #locations: Array<Location | undefined> = [];
  #routes: Route[] = [];
  #selectedRoute?: Route;
  #startMarker?: Marker;
  #endMarker?: Marker;
  #waypointMarkers: Array<Marker | undefined> = [];
  #labelMarkers: { route: Route; marker: Marker }[] = [];
  #lineLayerIds = new Map<string, string[]>();
  #hasAlternateListeners = false;

  #elementEventListeners = {
    locationschange: (event: MaptilerDirectionsElement.LocationsChangeEvent) => {
      this.#locations = event.detail.locations;
      this.#setLocationMarkers(this.#locations);
      this.#dispatch("locationschange", { locations: event.detail.locations });
    },
    routeselect: (event: MaptilerDirectionsElement.RouteSelectEvent) => {
      this.#setRoutes(this.#routes, event.detail.route);
      this.#dispatch("routeselect", { route: event.detail.route });
    },
    routeschange: (event: MaptilerDirectionsElement.RoutesChangeEvent) => {
      this.#setRoutes(event.detail.routes, event.detail.routes[0]);
      this.#dispatch("routeschange", { routes: event.detail.routes });
    },
    routesclear: () => {
      this.#setRoutes([], undefined);
      this.#dispatch("routesclear");
    },
    routesrequest: (event: MaptilerDirectionsElement.RoutesRequestEvent) => {
      this.#dispatch("routesrequest", { request: event.detail.request });
    },
    routeserror: (event: MaptilerDirectionsElement.RoutesErrorEvent) => {
      this.#dispatch("routeserror", { code: event.detail.code, message: event.detail.message });
    },
    routedetailopen: (event: MaptilerDirectionsElement.RouteDetailOpenEvent) => {
      this.#dispatch("routedetailopen", { route: event.detail.route });
    },
    routedetailclose: () => {
      this.#dispatch("routedetailclose");
    },
    reversetoggle: (event: MaptilerGeocoderEvent.ReverseToggleEvent) => {
      const [geocoder] = event.composedPath();

      if (event.detail.reverse) this.#setReverseGeocoder(geocoder as MaptilerGeocoderElement);
      else if (geocoder === this.#reverseGeocoder) this.#setReverseGeocoder(undefined);
    },
  };

  /** The field waiting for a click on the map to say where its place is. */
  #reverseGeocoder?: MaptilerGeocoderElement;

  /**
   * Whether a field waits for a click on the map, which the page is told of: the control takes that click, and a
   * page with its own use for clicks on the map would otherwise act on it too. One field taking over from another
   * is still the same wait.
   */
  #setReverseGeocoder(geocoder: MaptilerGeocoderElement | undefined) {
    if (geocoder === this.#reverseGeocoder) return;

    const wasWaiting = this.#reverseGeocoder !== undefined;

    this.#reverseGeocoder = geocoder;
    this.#syncCursor();

    if (!wasWaiting && geocoder) this.#dispatch("mappickstart");
    else if (wasWaiting && !geocoder) this.#dispatch("mappickend");
  }

  /** Hands the field waiting for it the click and keeps it from the map besides. */
  #handleClick = (event: MapMouseEvent) => {
    const geocoder = this.#reverseGeocoder;
    if (!geocoder) return;

    // A route under the click is not what was being clicked.
    event.preventDefault();
    this.#setReverseGeocoder(undefined);
    geocoder.handleMapClick([event.lngLat.lng, event.lngLat.lat]);
  };

  /** Set while the lines wait for the style to be ready to draw them. */
  #isWaitingForStyle = false;

  /** A style switch wipes every source and layer, so the route has to be put back. */
  #handleStyleData = () => {
    void this.#syncRouteLines();
  };

  /** The map only settles once everything has loaded, so lines that waited for the style can be drawn now. */
  #handleIdle = () => {
    if (!this.#isWaitingForStyle) return;

    this.#isWaitingForStyle = false;
    void this.#syncRouteLines();
  };

  #addEventListeners() {
    if (!this.#element || !this.#map) return;

    for (const [type, listener] of Object.entries(this.#elementEventListeners)) {
      this.#element.addEventListener(type, listener as EventListener);
    }

    this.#map.on("styledata", this.#handleStyleData);
    this.#map.on("idle", this.#handleIdle);
    this.#map.on("click", this.#handleClick);
  }

  #removeEventListeners() {
    if (!this.#element || !this.#map) return;

    for (const [type, listener] of Object.entries(this.#elementEventListeners)) {
      this.#element.removeEventListener(type, listener as EventListener);
    }

    this.#map.off("styledata", this.#handleStyleData);
    this.#map.off("idle", this.#handleIdle);
    this.#map.off("click", this.#handleClick);
    this.#removeAlternateListeners();
    this.#setReverseGeocoder(undefined);
  }

  #dispatch<E extends MaptilerDirectionsControlEventName>(type: E, detail?: Omit<MaptilerDirectionsControlEventType[E], "type" | "target">): this {
    return super.fire(type, detail);
  }

  /** The selection is drawn out of the same set as the alternates, so both are applied together and synced once. */
  #setRoutes(routes: Route[], selectedRoute: Route | undefined) {
    const hasNewRoutes = routes !== this.#routes;
    const hasNewSelection = selectedRoute && selectedRoute !== this.#selectedRoute;

    this.#routes = routes;
    this.#selectedRoute = selectedRoute;
    void this.#syncRouteLines();

    if (hasNewRoutes) this.#setRouteLabels(routes);
    else this.#styleRouteLabels();

    if (hasNewSelection) this.#fitRoute(selectedRoute);
  }

  /**
   * Gives every route a label on its line saying how long it takes, where it is told apart from the others best.
   * Labels that cover one another still, as on routes alike all the way, come apart once zooming in draws them
   * apart - until then, see `#styleRouteLabels` for which of them stands.
   */
  #setRouteLabels(routes: Route[]) {
    this.#removeRouteLabels();

    const positions = getLabelPositions(routes.map((route) => route.legs.flatMap((leg) => leg.geometry)));

    for (const [index, route] of routes.entries()) {
      const position = positions[index];
      const marker = position && this.#createRouteLabel(route, [position[0], position[1]]);

      if (marker) this.#labelMarkers.push({ route, marker });
    }

    this.#styleRouteLabels();
  }

  #createRouteLabel(route: Route, lngLat: LngLatLike): Marker | undefined {
    const map = this.#map;

    if (!map) return undefined;

    const element = map.getContainer().ownerDocument.createElement("maptiler-directions-route-label");

    element.label = formatDuration(route.summary.totalTime, this.#element?.locale);
    element.action = t("selectRoute", this.#element?.locale);
    // A label belongs to its line, so clicking one asks for the same thing clicking the line asks for. The
    // route itself is passed rather than a position in a list, which only the element could make sense of.
    element.addEventListener("click", () => this.#element?.selectRoute(route));

    const marker = new Marker({ element, collisionBehaviour: getLabelCollisionBehaviour(route === this.#selectedRoute) }).setLngLat(lngLat);

    // Workaround for getting non-inverted colour CSS properties
    marker.setShape("square");

    map.addMarker(marker);

    return marker;
  }

  /**
   * A label is coloured like the line it sits on, so a change of selection recolours rather than rebuilds - but
   * for the labels of the route chosen and the one that was. Where labels would cover one another, the chosen
   * route's stands and keeps its place, and the others give way to it and to the markers; which way a label goes
   * is set as it is made, so those two are made again, for the time shown never to be an alternate's in place of
   * the chosen one's. A new element, too: a hidden one is marked so, and would stay hidden by another marker.
   */
  #styleRouteLabels() {
    this.#labelMarkers = this.#labelMarkers.map(({ route, marker }) => {
      const isSelected = route === this.#selectedRoute;
      const label = marker.options.collisionBehaviour === getLabelCollisionBehaviour(isSelected) ? marker : (this.#remakeRouteLabel(route, marker) ?? marker);

      label.setInnerColor(isSelected ? undefined : this.#alternateColor);
      label.setPriority(isSelected ? SELECTED_LABEL_PRIORITY : ALTERNATE_LABEL_PRIORITY);

      return { route, marker: label };
    });
  }

  #remakeRouteLabel(route: Route, marker: Marker): Marker | undefined {
    const next = this.#createRouteLabel(route, marker.getLngLat());

    if (!next) return undefined;

    // The label just pressed is one made again, so the attention goes where it was.
    if (marker.getElement().matches(":focus")) next.getElement().focus();
    marker.remove();

    return next;
  }

  #removeRouteLabels() {
    for (const { marker } of this.#labelMarkers) marker.remove();

    this.#labelMarkers = [];
  }

  /** Moves the map to hold the route given */
  #fitRoute(route: Route) {
    const map = this.#map;
    const { flyTo = true } = this.#options;

    if (!map || !flyTo) return;

    // A route carries its own bounding box, in the `[minLon, minLat, maxLon, maxLat]` order `fitBounds` takes.
    map.fitBounds(route.summary.bbox, {
      padding: 50,
      maxZoom: 16,
      ...(typeof flyTo === "object" ? flyTo : {}),
    });
  }

  /** Each route as a single LineString - the legs are drawn together as one. */
  #getLineData(routes: Route[]): GeoJSON.FeatureCollection {
    return {
      type: "FeatureCollection",
      features: routes
        .map((route) => ({ route, coordinates: route.legs.flatMap((leg) => leg.geometry) }))
        .filter(({ coordinates }) => coordinates.length > 0)
        .map(({ route, coordinates }) => ({
          type: "Feature",
          properties: { [ROUTE_INDEX_PROPERTY]: this.#routes.indexOf(route) },
          geometry: { type: "LineString", coordinates },
        })),
    };
  }

  async #syncRouteLines() {
    const map = this.#map;
    if (!map) return;

    // Lines already drawn only need new data, which a source takes at any time. Drawing them afresh - at first, or
    // after a style switch took them away - has to wait: `addSource`/`addLayer` throw before the style is ready,
    // and `addPolyline` does no waiting of its own. The wait is for `idle` rather than `load`, which a map only
    // fires once in its life, never after a style switch; nor is the style loaded yet on any `styledata` of one.
    const isDrawn = map.getLayer(ALTERNATES_LAYER_ID) && map.getLayer(ROUTE_LAYER_ID);

    if (!isDrawn && !map.isStyleLoaded()) {
      this.#isWaitingForStyle = true;
      return;
    }

    // Alternates first so they end up underneath; both layers are created even when there is nothing to show,
    // which keeps that ordering fixed for the lifetime of the style.
    const { innerColor, outerColor } = this.#styleColors;

    await this.#syncLine(
      ALTERNATES_SOURCE_ID,
      ALTERNATES_LAYER_ID,
      { ...ALTERNATE_LINE_STYLE, lineColor: this.#alternateColor, outlineColor: outerColor },
      this.#getLineData(this.#routes.filter((route) => route !== this.#selectedRoute)),
    );
    await this.#syncLine(
      ROUTE_SOURCE_ID,
      ROUTE_LAYER_ID,
      { ...ROUTE_LINE_STYLE, lineColor: innerColor, outlineColor: outerColor },
      this.#getLineData(this.#selectedRoute ? [this.#selectedRoute] : []),
    );
  }

  async #syncLine(sourceId: string, layerId: string, style: object, data: GeoJSON.FeatureCollection) {
    const map = this.#map;
    if (!map) return;

    // `addPolyline` only ever adds - it throws on a duplicate layer id and ignores `data` for an existing
    // source - so it runs once and every later change goes through `setData`.
    if (map.getLayer(layerId)) {
      await map.getSource<GeoJSONSource>(sourceId)?.setData(data);
      return;
    }

    const { polylineLayerId, polylineOutlineLayerId } = await helpers.addPolyline(map, { sourceId, layerId, data, ...style });
    const createdLayerIds = [polylineLayerId, polylineOutlineLayerId].filter(Boolean);

    if (sourceId === ALTERNATES_SOURCE_ID) {
      map.addLayer({
        id: ALTERNATES_HIT_LAYER_ID,
        type: "line",
        source: sourceId,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-width": ALTERNATES_HIT_LINE_WIDTH, "line-opacity": 0 },
      });

      createdLayerIds.push(ALTERNATES_HIT_LAYER_ID);
      this.#addAlternateListeners();
    }

    this.#lineLayerIds.set(sourceId, createdLayerIds);
  }

  #addAlternateListeners() {
    const map = this.#map;
    if (!map || this.#hasAlternateListeners) return;

    this.#hasAlternateListeners = true;

    map.on("click", ALTERNATES_HIT_LAYER_ID, this.#handleAlternateClick);
    map.on("mouseenter", ALTERNATES_HIT_LAYER_ID, this.#handleAlternateEnter);
    map.on("mouseleave", ALTERNATES_HIT_LAYER_ID, this.#handleAlternateLeave);
  }

  #removeAlternateListeners() {
    const map = this.#map;
    if (!map || !this.#hasAlternateListeners) return;

    map.off("click", ALTERNATES_HIT_LAYER_ID, this.#handleAlternateClick);
    map.off("mouseenter", ALTERNATES_HIT_LAYER_ID, this.#handleAlternateEnter);
    map.off("mouseleave", ALTERNATES_HIT_LAYER_ID, this.#handleAlternateLeave);

    this.#hasAlternateListeners = false;
    this.#isOverAlternate = false;
    this.#syncCursor();
  }

  #handleAlternateClick = (event: LayerMouseEvent) => {
    if (event.defaultPrevented) return;

    const index = event.features?.[0]?.properties[ROUTE_INDEX_PROPERTY];
    if (typeof index === "number") this.#element?.selectRoute(index);
  };

  #isOverAlternate = false;

  #handleAlternateEnter = () => {
    this.#isOverAlternate = true;
    this.#syncCursor();
  };

  #handleAlternateLeave = () => {
    this.#isOverAlternate = false;
    this.#syncCursor();
  };

  /** A field waiting for a click is what a click is for, wherever it lands - a route under it included. */
  #syncCursor() {
    const canvas = this.#map?.getCanvas();
    if (canvas) canvas.style.cursor = this.#reverseGeocoder ? "crosshair" : this.#isOverAlternate ? "pointer" : "";
  }

  #removeRouteLines() {
    const map = this.#map;
    if (!map) return;

    for (const [sourceId, layerIds] of this.#lineLayerIds) {
      for (const layerId of layerIds) {
        if (map.getLayer(layerId)) map.removeLayer(layerId);
      }

      if (map.getSource(sourceId)) map.removeSource(sourceId);
    }

    this.#lineLayerIds.clear();
  }

  /**
   * Places a marker on each picked location - the first the start, the last the end, the rest waypoints along
   * the way. These are the places that were asked for rather than the ones a route was found between, so they
   * appear as they are picked, before there is any route, and stay where the user put them.
   */
  #setLocationMarkers(locations: Array<Location | undefined>) {
    const { startMarkerStyle, endMarkerStyle, waypointMarkerStyle } = this.#options;
    const [start, ...rest] = locations;
    const end = rest.pop();

    this.#startMarker = this.#setMarker(this.#startMarker, resolveMarkerStyle(startMarkerStyle, START_MARKER_STYLE), start);
    this.#endMarker = this.#setMarker(this.#endMarker, resolveMarkerStyle(endMarkerStyle, END_MARKER_STYLE), end);

    for (const marker of this.#waypointMarkers.splice(rest.length)) marker?.remove();

    this.#waypointMarkers = rest.map((location, index) => this.#setMarker(this.#waypointMarkers[index], resolveMarkerStyle(waypointMarkerStyle, WAYPOINT_MARKER_STYLE), location));
  }

  #setMarker(marker: Marker | undefined, style: MarkerStyle, location?: Location): Marker | undefined {
    if (!this.#map || !location) {
      marker?.remove();
      return undefined;
    }

    const lngLat: [number, number] = [location.lon, location.lat];
    const nextMarker = (marker ?? createMarker(style)).setLngLat(lngLat);

    this.#map.addMarker(nextMarker);

    return nextMarker;
  }

  #removeLocationMarkers() {
    for (const marker of [this.#startMarker, this.#endMarker, ...this.#waypointMarkers]) marker?.remove();

    this.#startMarker = undefined;
    this.#endMarker = undefined;
    this.#waypointMarkers = [];
  }

  // Typed overloads for the control's own events, following the SDK `Map`'s approach: add a narrow overload per
  // event map entry, then keep the inherited signature as a fallback so nothing is lost by overriding.
  override on<T extends MaptilerDirectionsControlEventName>(type: T, listener: (event: MaptilerDirectionsControlEventType[T]) => void): Subscription;
  override on(type: string, listener: Listener): Subscription;
  override on(type: string, listener: Listener): Subscription {
    return super.on(type, listener);
  }

  override once<T extends MaptilerDirectionsControlEventName>(type: T, listener: (event: MaptilerDirectionsControlEventType[T]) => void): this;
  override once<T extends MaptilerDirectionsControlEventName>(type: T): Promise<MaptilerDirectionsControlEventType[T]>;
  override once(type: string, listener?: Listener): this | Promise<unknown>;
  override once(type: string, listener?: Listener): this | Promise<unknown> {
    return listener ? super.once(type, listener) : super.once(type);
  }

  override off<T extends MaptilerDirectionsControlEventName>(type: T, listener: (event: MaptilerDirectionsControlEventType[T]) => void): this;
  override off(type: string, listener: Listener): this;
  override off(type: string, listener: Listener): this {
    return super.off(type, listener);
  }
}
