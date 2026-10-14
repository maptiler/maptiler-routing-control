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
export type MaptilerRoutingControlEventType = never;

export type MaptilerRoutingControlEventName = keyof MaptilerRoutingControlEventType;
