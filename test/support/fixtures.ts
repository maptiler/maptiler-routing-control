import type { Route, RouteLeg, RouteStep } from "../../src/directions/types";

/**
 * Routes as the API hands them over, with only the parts the components read filled in. Everything takes an
 * override, so a test says what matters to it and nothing else.
 */

export function createStep(step: Partial<RouteStep> = {}): RouteStep {
  return { length: 1.2, time: 90, streetName: "Hlavní", maneuver: { type: "turn-right", instruction: "Turn right onto Hlavní" }, ...step } as RouteStep;
}

export function createLeg(leg: Partial<RouteLeg> = {}): RouteLeg {
  return {
    geometry: [
      [14.4, 50.1],
      [14.5, 50.2],
      [14.6, 50.3],
    ],
    steps: [createStep()],
    summary: { totalTime: 600, totalLength: 5, bbox: [14.4, 50.1, 14.6, 50.3] },
    ...leg,
  } as RouteLeg;
}

export function createRoute(route: Partial<Route> = {}): Route {
  return {
    summary: { cost: 1, totalTime: 1800, totalLength: 12.3, bbox: [14.4, 50.1, 14.6, 50.3], toll: false, highway: true, ferry: false },
    legs: [createLeg()],
    ...route,
  } as Route;
}

/** A main route and two alternates, which is what the directions element asks the API for. */
export function createRoutes(count = 3): Route[] {
  return Array.from({ length: count }, (_, index) => createRoute({ summary: { ...createRoute().summary, totalTime: 1800 + index * 300 } }));
}
