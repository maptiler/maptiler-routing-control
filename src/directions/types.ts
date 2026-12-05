import type { RoutingRequest, RoutingRoute, RoutingRouteLeg, RoutingRouteManeuver, RoutingRouteStep, RoutingSummary } from "@maptiler/sdk";
import type { DistanceUnit, Locale } from "../types.js";

export type Route = RoutingRoute;
export type RouteRequest = RoutingRequest;
export type RouteSummary = RoutingSummary;
export type RouteLeg = RoutingRouteLeg;
export type RouteStep = RoutingRouteStep;
export type RouteManeuver = RoutingRouteManeuver;
export type CreatePdf = (route: Route, details: { name: string; locale?: Locale; distanceUnit: DistanceUnit }) => Promise<Blob | string>;
