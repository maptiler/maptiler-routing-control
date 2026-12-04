import { MapStyle, Map as SDKMap, config } from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { MaptilerDirectionsControl } from "../../src/directions/directions-control";
import type { MaptilerDirectionsControlOptions } from "../../src/directions/directions-control-options";
import "../../src/style.css";

import { getApiKey } from "./demo-utils";

/**
 * Everything the placement demos have in common: a map, a directions control on it, and the control's events on
 * the console. Each demo is then the one line that says where the panel goes.
 */
export function createControlDemo(options: MaptilerDirectionsControlOptions = {}): { map: SDKMap; control: MaptilerDirectionsControl } {
  config.apiKey = getApiKey();

  const map = new SDKMap({
    container: "map",
    center: [14.42, 50.08],
    zoom: 7,
    style: MapStyle.STREETS,
  });

  const control = new MaptilerDirectionsControl(options);

  map.addControl(control, (!options.placement || options.placement === "sidebar") && (!options.side || options.side === "right") ? "top-right" : "top-left");

  control.on("locationschange", (event) => {
    console.log("locationschange", event.locations);
  });

  control.on("routeselect", (event) => {
    console.log("routeselect", event.route);
  });

  control.on("routeschange", (event) => {
    console.log("routeschange", event.routes);
  });

  control.on("routesclear", () => {
    console.log("routesclear");
  });

  return { map, control };
}
