import type { Location, Route } from "../types.ts";
import type { MaptilerRoutingControl } from "./routing-control.ts";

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
};

export type LocationsChangeEvent = MaptilerRoutingControlEventType["locationschange"];
export type RouteSelectEvent = MaptilerRoutingControlEventType["routeselect"];
export type RoutesChangeEvent = MaptilerRoutingControlEventType["routeschange"];
export type RoutesClearEvent = MaptilerRoutingControlEventType["routesclear"];

export type MaptilerRoutingControlEventName = keyof MaptilerRoutingControlEventType;
