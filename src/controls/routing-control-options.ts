import type { DistanceUnit, Locale, Profile, ProfileDisplayMode } from "../types.ts";

export type MaptilerRoutingControlOptions = {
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
   * Default: `true`.
   */
  session?: boolean;

  /**
   * Unit used for distances in the UI and requested from the API.
   *
   * Default: `"km"`.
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
};
