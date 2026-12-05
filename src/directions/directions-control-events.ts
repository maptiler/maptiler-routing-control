import type { RoutingControlEvent } from "../controls/routing-control-events.js";
import type { ApiErrorCode, Location } from "../types.js";
import type { MaptilerDirectionsControl } from "./directions-control.js";
import type { Route, RouteRequest } from "./types.js";

type DirectionsControlEvent<TType extends string, TProps extends object = object> = RoutingControlEvent<TType, TProps, MaptilerDirectionsControl>;

/** Events fired by the control */
export type MaptilerDirectionsControlEventType = {
  /** Fired when locations picked by user change. Entry is `undefined` if that particular place hasn't been picked yet. */
  locationschange: DirectionsControlEvent<"locationschange", { locations: Array<Location | undefined> }>;
  /** Fired when a route becomes the selected one. */
  routeselect: DirectionsControlEvent<"routeselect", { route: Route }>;
  /** Fired when a new set of routes is found, the main one first. */
  routeschange: DirectionsControlEvent<"routeschange", { routes: Route[] }>;
  /** Fired when the results go away, taking the selection with them. */
  routesclear: DirectionsControlEvent<"routesclear">;
  /** Fired when routes are asked for, with what is sent to the Routing API. A `routeschange` or `routeserror` follows. */
  routesrequest: DirectionsControlEvent<"routesrequest", { request: RouteRequest }>;
  /** Fired when no routes could be found, with the API's error code - or `MT_NETWORK_ERROR` where nothing answered. */
  routeserror: DirectionsControlEvent<"routeserror", { code: ApiErrorCode; message?: string }>;
  /** Fired when a field starts waiting for a click on the map, which the control then takes - and keeps from the map. */
  mappickstart: DirectionsControlEvent<"mappickstart">;
  /** Fired when the field stops waiting, whether the click came or the user went back to the fields. */
  mappickend: DirectionsControlEvent<"mappickend">;
  /** Fired when the detail of a route - its turn-by-turn directions and exports - is opened. */
  routedetailopen: DirectionsControlEvent<"routedetailopen", { route: Route }>;
  /** Fired when the route detail is closed, back to the routes. */
  routedetailclose: DirectionsControlEvent<"routedetailclose">;
};

export type LocationsChangeEvent = MaptilerDirectionsControlEventType["locationschange"];
export type RouteSelectEvent = MaptilerDirectionsControlEventType["routeselect"];
export type RoutesChangeEvent = MaptilerDirectionsControlEventType["routeschange"];
export type RoutesClearEvent = MaptilerDirectionsControlEventType["routesclear"];
export type RoutesRequestEvent = MaptilerDirectionsControlEventType["routesrequest"];
export type RoutesErrorEvent = MaptilerDirectionsControlEventType["routeserror"];
export type MapPickStartEvent = MaptilerDirectionsControlEventType["mappickstart"];
export type MapPickEndEvent = MaptilerDirectionsControlEventType["mappickend"];
export type RouteDetailOpenEvent = MaptilerDirectionsControlEventType["routedetailopen"];
export type RouteDetailCloseEvent = MaptilerDirectionsControlEventType["routedetailclose"];

export type MaptilerDirectionsControlEventName = keyof MaptilerDirectionsControlEventType;
