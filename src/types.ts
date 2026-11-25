import type {
  MapTilerMarkerElementOptions,
  MapTilerMarkerSVGOptions,
  RoutingAvoidances,
  RoutingBBox,
  RoutingBicycleOptions,
  RoutingCarOptions,
  RoutingDistanceUnit,
  RoutingInstructionsLanguage,
  RoutingLocation,
  RoutingManeuverType,
  RoutingPedestrianOptions,
  RoutingProfile,
  RoutingProfileSelection,
  RoutingRoute,
  RoutingRouteLeg,
  RoutingRouteManeuver,
  RoutingRouteStep,
  RoutingSummary,
  RoutingTruckOptions,
  Map as SDKMap,
} from "@maptiler/sdk";

import type { PlaceType as GeocodingPlaceType } from "@maptiler/geocoding-control/maptilersdk";

export type { Position } from "geojson";

export type Route = RoutingRoute;
export type RouteSummary = RoutingSummary;
export type RouteLeg = RoutingRouteLeg;
export type RouteStep = RoutingRouteStep;
export type RouteManeuver = RoutingRouteManeuver;
export type ManeuverType = RoutingManeuverType;
export type BoundingBox = RoutingBBox;
export type Location = Pick<RoutingLocation, "lon" | "lat"> & { name?: string };
export type SimpleLocale = RoutingInstructionsLanguage;
export type ExtendedLocale = `${RoutingInstructionsLanguage}-${string}`;
export type Locale = SimpleLocale | ExtendedLocale | [...string[], SimpleLocale | ExtendedLocale];
export type DistanceUnit = RoutingDistanceUnit;
export type ProfileDisplayMode = "icon" | "text" | "both";
export type PlaceType = GeocodingPlaceType;
export type Profile = RoutingProfile;
export type CarOptions = RoutingCarOptions & { mode: NonNullable<RoutingCarOptions["mode"]> };
export type TruckOptions = RoutingTruckOptions;
export type BicycleOptions = RoutingBicycleOptions & { type: NonNullable<RoutingBicycleOptions["type"]> };
export type PedestrianOptions = RoutingPedestrianOptions;
export type Avoidances = RoutingAvoidances;
export type ProfileSelection = Required<RoutingProfileSelection<CarOptions, TruckOptions, BicycleOptions, PedestrianOptions>>;
export type CreatePdf = (route: Route, details: { name: string; locale?: Locale; distanceUnit: DistanceUnit }) => Promise<Blob | string>;

export type MarkerStyle = MapTilerMarkerSVGOptions | MapTilerMarkerElementOptions;
export type FitBoundsOptions = NonNullable<Parameters<SDKMap["fitBounds"]>[1]>;

// @TODO consider moving this to client.js, although it is not part of OpenApi definitions
export type ApiErrorCode =
  | "MT_NETWORK_ERROR"
  | "MT_MAX_AVOID_LOCATIONS_LIMIT"
  | "MT_MAX_LOCATIONS_LIMIT"
  | "MT_MIN_LOCATIONS_LIMIT"
  | "MT_MIN_WAYPOINTS_LIMIT"
  | "MT_ARRIVAL_DEPARTURE_CONFLICT"
  | "MT_MIN_NODES_LIMIT"
  | "MT_MAX_TIME_LIMIT"
  | "MT_MAX_DISTANCE_LIMIT"
  | "MT_UNCONNECTED_REGIONS"
  | "MT_NO_SUITABLE_EDGES"
  | "MT_LOCATION_UNREACHABLE"
  | "MT_PATH_NOT_FOUND"
  | "MT_INVALID_LOCATION"
  | "MT_INVALID_DATETIME"
  | "MT_PROFILE_CONSTRAINT"
  | "MT_ROUTING"
  | "MT_UNEXPECTED"
  | "MT_UNAVAILABLE"
  | "MT_KEY_INVALID"
  | "MT_INVALID_REQUEST"
  | "MT_AVOID_LOCATIONS"
  | `MT_API_${string}`;
