/**
 * The directions control: routes between places picked by the user, drawn on the map and listed in a panel.
 *
 * Also re-exports what of the shared entry point a user of the control needs - the types its options and events
 * are made of, and the translations config - so that the control can be used from this entry point alone.
 *
 * @module @maptiler/routing-control/directions
 */

import "../style.css";

export * from "./configuration.js";
export * from "./directions-control-events.js";
export * from "./directions-control-options.js";
export * from "./directions-control.js";
export { MaptilerDirectionsControl as DirectionsControl } from "./directions-control.js";
export * from "./directions.js";
export * from "./gpx.js";
export * from "./route-detail.js";
export * from "./route-label.js";
export * from "./route-tile.js";
export * from "./types.js";

// Shared, re-exported for users of the control
export type { LocationsChangeEvent, MapPickEndEvent, MapPickStartEvent } from "../controls/routing-control-events.js";
export type { MaptilerRoutingControlPlacement } from "../controls/routing-control-options.js";
export { translationsConfig, type TranslationOverrides, type Translations } from "../i18n/index.js";
export type { ApiErrorCode, DistanceUnit, FitBoundsOptions, Locale, Location, MarkerStyle, PlaceType, Profile, ProfileDisplayMode } from "../types.js";
