import type { Evented } from "@maptiler/sdk";
import type { Location } from "../types.js";

/** Shape of an event fired by a control, with the properties passed to `fire(type, properties)` merged in. */
export type RoutingControlEvent<TType extends string, TProps extends object = object, TTarget extends Evented = Evented> = { type: TType; target: TTarget } & TProps;

/** Fired when locations picked by user change. Entry is `undefined` if that particular place hasn't been picked yet. */
export type LocationsChangeEvent<TTarget extends Evented = Evented> = RoutingControlEvent<"locationschange", { locations: Array<Location | undefined> }, TTarget>;

/** Fired when a field starts waiting for a click on the map, which the control then takes - and keeps from the map. */
export type MapPickStartEvent<TTarget extends Evented = Evented> = RoutingControlEvent<"mappickstart", object, TTarget>;

/** Fired when the field stops waiting, whether the click came or the user went back to the fields. */
export type MapPickEndEvent<TTarget extends Evented = Evented> = RoutingControlEvent<"mappickend", object, TTarget>;
