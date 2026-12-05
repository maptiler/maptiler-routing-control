import type { Evented } from "@maptiler/sdk";

/** Shape of an event fired by a control, with the properties passed to `fire(type, properties)` merged in. */
export type RoutingControlEvent<TType extends string, TProps extends object = object, TTarget extends Evented = Evented> = { type: TType; target: TTarget } & TProps;
