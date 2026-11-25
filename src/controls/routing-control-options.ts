import type { CreatePdf, DistanceUnit, FitBoundsOptions, Locale, MarkerStyle, PlaceType, Profile, ProfileDisplayMode } from "../types.js";

/**
 * Where the control puts its panel. Settled when the control is added to a map - changing it afterwards has no
 * effect.
 *
 * - `"sidebar"` gives the panel a container of its own beside the map, on the side `side` names. Unless
 *   `collapsible` is turned off, the panel starts hidden and the map gets a button that shows and hides it.
 * - `"element"` puts the panel inside an element of yours, named by `target`, and leaves its placing to you.
 * - `"control"` puts the panel where map controls go, in the corner `addControl` was given.
 *
 * Default: `"sidebar"`.
 */
export type MaptilerRoutingControlPlacement =
  | {
      placement?: "sidebar";

      /**
       * Which side of the map the panel is on.
       *
       * Default: `"right"`.
       */
      side?: "left" | "right";

      /**
       * Whether the panel starts hidden, with a button among the map controls to show and hide it.
       *
       * Default: `true`.
       */
      collapsible?: boolean;
    }
  | {
      placement: "element";

      /** The element the panel is put inside. */
      target: HTMLElement;
    }
  | { placement: "control" };

export type MaptilerRoutingControlOptions = MaptilerRoutingControlPlacement & {
  /**
   * Maptiler API key.
   *
   * Default: The same API key as the connected map uses.
   */
  apiKey?: string;

  /**
   * Specifies whether the geocoding and routing runs with a session logic.
   * A "session" is started at the initialization of the MapTiler SDK and finished when
   * the browser page is being closed or refreshed.
   * When this option is enabled, extra URL param `mtsid` is added to queries
   * to the MapTiler Cloud API. This allows MapTiler to enable "session based billing".
   *
   * Default: as `session` of the SDK config says, which is `true` unless set otherwise.
   */
  session?: boolean;

  /**
   * The kinds of place a search for a place by name looks among - see `types` of the
   * [Geocoding API](https://docs.maptiler.com/cloud/api/geocoding/).
   *
   * Default: `DEFAULT_GEOCODING_TYPES` - every kind but the seas and landforms (`continental_marine`,
   * `major_landform`) and the statistical units (`joint_municipality`, `joint_submunicipality`).
   */
  geocodingTypes?: PlaceType[];

  /**
   * The kinds of place a point - clicked on the map, or where the device is - is listed as, for a place there to
   * be picked instead of the point itself.
   *
   * Default: the same as `geocodingTypes`.
   */
  reverseGeocodingTypes?: PlaceType[];

  /**
   * Unit used for distances in the UI and requested from the API.
   *
   * Default: `"mi"` if locale is set to United States/Myanmar/Liberia, `"km"` otherwise.
   */
  distanceUnit?: DistanceUnit;

  /**
   * Locale (or fallback list of locales) used for the UI and for instructions requested from the API.
   *
   * Default: The same language as the connected map uses, falling back to English.
   */
  locale?: Locale;

  /**
   * Whether the means-of-transport buttons show an icon, a label, or both.
   *
   * Default: `"both"`.
   */
  profileDisplayMode?: ProfileDisplayMode;

  /**
   * Which means of transport to offer, in the given order.
   *
   * Default: all of them - `["car", "truck", "bicycle", "pedestrian"]`.
   */
  profiles?: Profile[];

  /**
   * Makes a PDF of a route, which the route in detail then offers to download alongside its other exports.
   *
   * Called when the download is asked for, with the route and what goes with it: the name the route is
   * exported under (the places it runs between, or their coordinates where they have no names), and the
   * locale and distance unit the panel shows it in. Expected to resolve to the PDF itself, or to an address it
   * can be downloaded from. The file is named `route.pdf` - except one at an address on another
   * origin, which is named, and downloaded rather than opened, only as its server says by `Content-Disposition`.
   *
   * Default: none - there is no PDF download.
   */
  createPdf?: CreatePdf;

  /**
   * Styling of the marker at the start of the selected route.
   *
   * Replaces the default style rather than extending it, so a style that only names a colour also drops the
   * default shape and size. The exception is `priority`, which the control supplies to keep the ends of the
   * route stacked above the waypoints in between - pass your own to take the stacking over.
   *
   * Default: a small circle in the route colour.
   */
  startMarkerStyle?: MarkerStyle;

  /**
   * Styling of the marker at the end of the selected route.
   *
   * Replaces the default style rather than extending it, so a style that only names a colour also drops the
   * default shape and size. The exception is `priority`, which the control supplies to keep the ends of the
   * route stacked above the waypoints in between - pass your own to take the stacking over.
   *
   * Default: a pin in the route colour.
   */
  endMarkerStyle?: MarkerStyle;

  /**
   * Styling of the markers at the waypoints of the selected route - the stops it passes through between its
   * start and its end. Every waypoint is drawn alike.
   *
   * Replaces the default style rather than extending it, so a style that only names a colour also drops the
   * default shape and size. The exception is `priority`, which the control supplies to keep the ends of the
   * route stacked above the waypoints in between - pass your own to take the stacking over.
   *
   * Default: a smaller circle in the route colour.
   */
  waypointMarkerStyle?: MarkerStyle;

  /**
   * Whether the map follows the selected route - the main one when results arrive, and whichever route is
   * picked out of them afterwards.
   *
   * - `false` leaves the camera where it is.
   * - `true` moves it with the default padding and animation.
   * - An object is handed to the map's `fitBounds`, which is what the move is made with, and replaces whichever
   *   of the defaults it names.
   *
   * Default: `true`.
   */
  flyTo?: boolean | FitBoundsOptions;
};
