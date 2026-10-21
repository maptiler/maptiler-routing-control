import { MapStyle, Map as SDKMap, config } from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { MaptilerRoutingControl } from "../../src/controls/routing-control.ts";

import { getApiKey } from "./demo-utils.ts";

config.apiKey = getApiKey();

const map = new SDKMap({
  container: "map",
  center: [14.42, 50.08],
  zoom: 7,
});

const control = new MaptilerRoutingControl();

map.addControl(control, "top-left");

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
