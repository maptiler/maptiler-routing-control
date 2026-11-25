import type {
  ApiErrorCode as ClientApiErrorCode,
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
  RoutingRequest,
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
export type RouteRequest = RoutingRequest;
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

export type ApiErrorCode = ClientApiErrorCode | "MT_NETWORK_ERROR";
