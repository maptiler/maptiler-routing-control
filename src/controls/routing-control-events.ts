import type { ApiErrorCode, Location, Route, RouteRequest } from "../types.js";
import type { MaptilerRoutingControl } from "./routing-control.js";

/**
 * Shape of an event fired by the control, with the properties passed to `fire(type, properties)` merged in.
 *
 * Mirrors the SDK's own `SDKMapEvent` helper (`Event & { target } & TProps`), but spells out MapLibre's
 * `Event<TType>` (`{ type: TType; target?: unknown }`) inline: the SDK can import it because it depends on
 * `maplibre-gl` directly, whereas here it is only a transitive dependency and does not resolve.
 */
export type RoutingControlEvent<TType extends string, TProps extends object = object> = { type: TType; target: MaptilerRoutingControl } & TProps;

/** Events fired by the control */
export type MaptilerRoutingControlEventType = {
  /** Fired when locations picked by user change. Entry is `undefined` if that particular place hasn't been picked yet. */
  locationschange: RoutingControlEvent<"locationschange", { locations: Array<Location | undefined> }>;
  /** Fired when a route becomes the selected one. */
  routeselect: RoutingControlEvent<"routeselect", { route: Route }>;
  /** Fired when a new set of routes is found, the main one first. */
  routeschange: RoutingControlEvent<"routeschange", { routes: Route[] }>;
  /** Fired when the results go away, taking the selection with them. */
  routesclear: RoutingControlEvent<"routesclear">;
  /** Fired when routes are asked for, with what is sent to the Routing API. A `routeschange` or `routeserror` follows. */
  routesrequest: RoutingControlEvent<"routesrequest", { request: RouteRequest }>;
  /** Fired when no routes could be found, with the API's error code - or `MT_NETWORK_ERROR` where nothing answered. */
  routeserror: RoutingControlEvent<"routeserror", { code: ApiErrorCode; message?: string }>;
  /** Fired when a field starts waiting for a click on the map, which the control then takes - and keeps from the map. */
  mappickstart: RoutingControlEvent<"mappickstart">;
  /** Fired when the field stops waiting, whether the click came or the user went back to the fields. */
  mappickend: RoutingControlEvent<"mappickend">;
  /** Fired when the turn-by-turn directions of a route are opened. */
  directionsopen: RoutingControlEvent<"directionsopen", { route: Route }>;
  /** Fired when the directions are closed, back to the routes. */
  directionsclose: RoutingControlEvent<"directionsclose">;
};

export type LocationsChangeEvent = MaptilerRoutingControlEventType["locationschange"];
export type RouteSelectEvent = MaptilerRoutingControlEventType["routeselect"];
export type RoutesChangeEvent = MaptilerRoutingControlEventType["routeschange"];
export type RoutesClearEvent = MaptilerRoutingControlEventType["routesclear"];
export type RoutesRequestEvent = MaptilerRoutingControlEventType["routesrequest"];
export type RoutesErrorEvent = MaptilerRoutingControlEventType["routeserror"];
export type MapPickStartEvent = MaptilerRoutingControlEventType["mappickstart"];
export type MapPickEndEvent = MaptilerRoutingControlEventType["mappickend"];
export type DirectionsOpenEvent = MaptilerRoutingControlEventType["directionsopen"];
export type DirectionsCloseEvent = MaptilerRoutingControlEventType["directionsclose"];

export type MaptilerRoutingControlEventName = keyof MaptilerRoutingControlEventType;
