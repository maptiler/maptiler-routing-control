/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { getAdaptiveColorsForStyle, type Marker } from "@maptiler/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MaptilerDirectionsElement } from "../src/directions/directions";
import { MaptilerDirectionsControl } from "../src/directions/directions-control";
import type { MaptilerDirectionsRouteLabel } from "../src/directions/route-label";
import type { Route } from "../src/directions/types";
import type { Location } from "../src/types";
import { tick, unmountAll } from "./support/dom";
import { createLeg, createRoute, createRoutes } from "./support/fixtures";
import { createMapStub, type MapStub } from "./support/map-stub";

describe("what the control puts on the map", () => {
  let stub: MapStub;
  let control: MaptilerDirectionsControl;
  let element: HTMLElement;

  /** The element the control listens to, spoken for by the events it would send. */
  const report = (type: string, detail: unknown) => element.dispatchEvent(new CustomEvent(type, { detail }));
  const pick = (...locations: Array<Location | undefined>) => report("locationschange", { locations });
  const found = (routes: Route[]) => report("routeschange", { routes });
  const chose = (route: Route) => report("routeselect", { route });

  beforeEach(() => {
    unmountAll();
    stub = createMapStub();
    control = new MaptilerDirectionsControl({ placement: "control" });
    const controlElement = control.onAdd(stub.map);
    stub.container.appendChild(controlElement);
    element = controlElement.querySelector("maptiler-directions")!;
  });

  afterEach(() => {
    control.onRemove();
    stub.remove();
  });

  describe("the key and the session", () => {
    it("hands the panel the map's key where it was given none, and leaves the session to the SDK", () => {
      expect((element as MaptilerDirectionsElement).apiKey).toBe("test-key");
      expect((element as MaptilerDirectionsElement).session).toBeUndefined();
    });

    it("hands it the key and the session it was given", () => {
      const own = new MaptilerDirectionsControl({ placement: "control", apiKey: "own-key", session: false });
      const directions = own.onAdd(stub.map).querySelector("maptiler-directions")!;

      expect([directions.apiKey, directions.session]).toEqual(["own-key", false]);
      own.onRemove();
    });

    it("hands them on again when they change", () => {
      control.setOptions({ apiKey: "other-key", session: true });

      expect((element as MaptilerDirectionsElement).apiKey).toBe("other-key");
      expect((element as MaptilerDirectionsElement).session).toBe(true);
    });
  });

  describe("what the panel tells the page", () => {
    it("is passed on: the asking for routes, a failure, and the route detail opening and closing", () => {
      const [route] = createRoutes();
      const request = { profile: "car", locations: [] };
      const heard: unknown[] = [];

      for (const type of ["routesrequest", "routeserror", "routedetailopen", "routedetailclose"] as const) {
        control.on(type, (event) => heard.push(event));
      }

      report("routesrequest", { request });
      report("routeserror", { code: "MT_NETWORK_ERROR", message: "Failed to fetch" });
      report("routedetailopen", { route });
      report("routedetailclose", undefined);

      // Each one also carries the control as its target.
      expect(heard).toMatchObject([
        { type: "routesrequest", request, target: control },
        { type: "routeserror", code: "MT_NETWORK_ERROR", message: "Failed to fetch" },
        { type: "routedetailopen", route },
        { type: "routedetailclose" },
      ]);
    });
  });

  describe("the kinds of place", () => {
    it("hands the panel those to look among, and takes them back when unset", () => {
      const directions = element as MaptilerDirectionsElement;

      control.setOptions({ geocodingTypes: ["address"], reverseGeocodingTypes: ["poi"] });

      expect([directions.geocodingTypes, directions.reverseGeocodingTypes]).toEqual([["address"], ["poi"]]);

      control.setOptions({ geocodingTypes: undefined, reverseGeocodingTypes: undefined });

      expect([directions.geocodingTypes, directions.reverseGeocodingTypes]).toEqual([undefined, undefined]);
    });
  });

  describe("options set back to undefined", () => {
    const directions = () => element as MaptilerDirectionsElement;

    it("go back to their defaults on the panel, as if never set", () => {
      control.setOptions({ distanceUnit: "mi", locale: "de", profileDisplayMode: "icon", profiles: ["car"] });

      expect([directions().distanceUnit, directions().locale, directions().profileDisplayMode, directions().profiles]).toEqual(["mi", "de", "icon", ["car"]]);

      control.setOptions({ distanceUnit: undefined, locale: undefined, profileDisplayMode: undefined, profiles: undefined });

      // The language is the map's, and the unit is the one that language reads distances in.
      expect([directions().distanceUnit, directions().locale, directions().profileDisplayMode, directions().profiles]).toEqual([
        "km",
        "en",
        "both",
        ["car", "truck", "bicycle", "pedestrian"],
      ]);
    });
  });

  describe("markers", () => {
    it("puts one on each place as it is picked, before any route is found", () => {
      pick(undefined, { lon: 14.6, lat: 50.3 });

      expect(stub.markers.map((marker) => marker.getLngLat().toArray())).toEqual([[14.6, 50.3]]);
    });

    it("tells the ends of the journey from the stops along it by their shape", () => {
      pick({ lon: 1, lat: 1 }, { lon: 2, lat: 2 }, { lon: 3, lat: 3 });

      expect(stub.markers.map((marker) => marker.getShape())).toEqual(["circle", "maptiler", "circle"]);
      expect(stub.markers.map((marker) => marker.getSize())).toEqual(["s", "m", "xs"]);
    });

    it("keeps a stop's place in the order while it is still empty", () => {
      pick({ lon: 1, lat: 1 }, undefined, { lon: 3, lat: 3 });
      const [start, end] = stub.markers;

      pick({ lon: 1, lat: 1 }, { lon: 2, lat: 2 }, { lon: 3, lat: 3 });

      // The two that were already there were moved, not made again, and the new one took the place between.
      expect(stub.markers).toHaveLength(3);
      expect(stub.markers[0]).toBe(start);
      expect(stub.markers[1]).toBe(end);
      expect(stub.markers[2].getLngLat().toArray()).toEqual([2, 2]);
    });

    it("leaves their colours to the map style", () => {
      pick({ lon: 1, lat: 1 }, { lon: 2, lat: 2 });

      expect(stub.markers.map((marker) => marker.options.innerColor ?? marker.options.outerColor)).toEqual([undefined, undefined]);
    });

    it("takes them off the map when the control goes", () => {
      pick({ lon: 1, lat: 1 }, { lon: 2, lat: 2 });
      const [marker] = stub.markers;

      control.onRemove();

      expect(marker.getElement().isConnected).toBe(false);
    });
  });

  describe("labels", () => {
    /** A label is a marker whose content is one - the element is either the marker's own or just inside it. */
    const labelOf = (marker: Marker) => {
      const element = marker.getElement();

      return element.localName === "maptiler-directions-route-label"
        ? (element as MaptilerDirectionsRouteLabel)
        : element.querySelector<MaptilerDirectionsRouteLabel>("maptiler-directions-route-label");
    };
    const labels = () => stub.markers.filter((marker) => labelOf(marker) && marker.getElement().isConnected);
    const labelFor = (time: string) => labels().find((marker) => labelOf(marker)!.label === time)!;

    it("gives every route one, saying how long it takes", () => {
      found(createRoutes());

      expect(labels().map((marker) => labelOf(marker)!.label)).toEqual(["30m", "35m", "40m"]);
    });

    it("says what pressing one would do, for a reader who cannot see where it sits", async () => {
      found(createRoutes());
      await tick();

      expect(labels().map((marker) => labelOf(marker)!.getAttribute("aria-label"))).toEqual(["Select this route, 30m", "Select this route, 35m", "Select this route, 40m"]);
    });

    it("takes the colour the page gives the panel for the ones not chosen", () => {
      const routes = createRoutes();

      stub.container.style.setProperty("--mt-routing-color-background-accent-muted", "#123456");
      found(routes);
      chose(routes[1]);

      expect(labelFor("30m").getInnerColor()).toBe("#123456");
    });

    it("falls back to the route's own colour for the others where the page names none", () => {
      const routes = createRoutes();

      found(routes);
      chose(routes[1]);

      // Nothing is set on the panel here, as on a page that loads none of our styles.
      expect(labelFor("30m").getInnerColor()).toBe(getAdaptiveColorsForStyle("streets").innerColor);
    });

    it("leaves the chosen one's colour unset, for the SDK to take from the style", () => {
      const routes = createRoutes();

      stub.container.style.setProperty("--mt-routing-color-background-accent-muted", "#123456");
      found(routes);
      chose(routes[1]);

      expect(labelFor("35m").getInnerColor()).not.toBe("#123456");
    });

    it("puts each where its route goes its own way, rather than the middle the routes share", () => {
      const parting = (side: 1 | -1) =>
        createRoute({
          legs: [
            createLeg({
              geometry: [
                [14.0, 50.0],
                [14.55, 50.0],
                [14.6, 50.0 + side * 0.03],
                [14.65, 50.0 + side * 0.03],
                [14.7, 50.0],
                [15.0, 50.0],
              ],
            }),
          ],
        });

      found([parting(-1), parting(1)]);

      const [south, north] = labels().map((marker) => marker.getLngLat());

      expect(south.lat).toBeLessThan(49.98);
      expect(north.lat).toBeGreaterThan(50.02);
    });

    // Routes alike all the way have nowhere to put them apart, so that is left to the map, which draws them apart
    // as it zooms in.
    it("has the others give way where they still meet the chosen one's, which stands", () => {
      const routes = createRoutes();

      found(routes);
      chose(routes[1]);

      expect(["30m", "35m", "40m"].map((time) => labelFor(time).options.collisionBehaviour)).toEqual(["hide-by-priority", "always-show", "hide-by-priority"]);
      expect(["30m", "35m", "40m"].map((time) => labelFor(time).getPriority())).toEqual([1, 2, 1]);
    });

    it("has the newly chosen one stand instead, keeping the attention on it when it was the one pressed", () => {
      const routes = createRoutes();

      found(routes);
      chose(routes[0]);
      labelOf(labelFor("40m"))!.focus();

      chose(routes[2]);

      expect(labels()).toHaveLength(3);
      expect(labels().filter((marker) => marker.options.collisionBehaviour === "always-show")).toEqual([labelFor("40m")]);
      expect(labelOf(labelFor("40m"))!.matches(":focus")).toBe(true);
    });

    it("keeps every one where it was when another is chosen", () => {
      const routes = createRoutes();
      const places = () => ["30m", "35m", "40m"].map((time) => labelFor(time).getLngLat().toArray());

      found(routes);
      chose(routes[0]);
      const before = places();

      chose(routes[2]);

      expect(places()).toEqual(before);
    });

    it("recolours rather than rebuilds the labels the choice did not move between", () => {
      const routes = createRoutes();

      found(routes);
      chose(routes[0]);
      const untouched = labelFor("35m");

      chose(routes[2]);

      expect(labelFor("35m")).toBe(untouched);
    });
  });

  describe("lines", () => {
    const layer = (id: string) => stub.layers.find((candidate) => candidate.id === id);
    const source = (id: string) => stub.sources.find((candidate) => candidate.id === id);
    const features = (id: string) => (source(id)?.data as GeoJSON.FeatureCollection | undefined)?.features ?? [];

    it("draws the chosen route in the colours of the map style", async () => {
      found(createRoutes());
      await tick();

      const { innerColor, outerColor } = getAdaptiveColorsForStyle("streets");

      expect(layer("maptiler-routing-route-line")?.paint?.["line-color"]).toBe(innerColor);
      expect(layer("maptiler-routing-route-line_outline")?.paint?.["line-color"]).toBe(outerColor);
    });

    it("draws the others in the colour the page gives the panel", async () => {
      stub.container.style.setProperty("--mt-routing-color-background-accent-muted", "#123456");
      found(createRoutes());
      await tick();

      expect(layer("maptiler-routing-alternates-line")?.paint?.["line-color"]).toBe("#123456");
    });

    it("draws them in the route's own colour where the page names none", async () => {
      found(createRoutes());
      await tick();

      expect(layer("maptiler-routing-alternates-line")?.paint?.["line-color"]).toBe(getAdaptiveColorsForStyle("streets").innerColor);
    });

    it("keeps the chosen route out of the others", async () => {
      const routes = createRoutes();

      found(routes);
      await tick();

      expect(features("maptiler-routing-route")).toHaveLength(1);
      expect(features("maptiler-routing-alternates")).toHaveLength(2);
    });

    it("says on each line which route it is, so that clicking one can tell", async () => {
      const routes = createRoutes();

      found(routes);
      chose(routes[2]);
      await tick();

      expect(features("maptiler-routing-route").map((feature) => feature.properties?.routeIndex as number | undefined)).toEqual([2]);
      expect(features("maptiler-routing-alternates").map((feature) => feature.properties?.routeIndex as number | undefined)).toEqual([0, 1]);
    });

    it("gives the others a wider line than is drawn, to be clicked on", async () => {
      found(createRoutes());
      await tick();

      const drawn = layer("maptiler-routing-alternates-line")?.paint?.["line-width"] as number;
      const hit = layer("maptiler-routing-alternates-hit")?.paint?.["line-width"] as number;

      expect(hit).toBeGreaterThan(drawn);
      expect(layer("maptiler-routing-alternates-hit")?.paint?.["line-opacity"]).toBe(0);
    });

    it("draws them again, in the new colours, once a new style has loaded", async () => {
      found(createRoutes());
      await tick();

      stub.changeStyle("streets-dark");
      await tick();

      expect(layer("maptiler-routing-route-line")).toBeUndefined();

      stub.finishLoading();
      await tick();

      expect(layer("maptiler-routing-route-line")?.paint?.["line-color"]).toBe(getAdaptiveColorsForStyle("streets-dark").innerColor);
      expect(features("maptiler-routing-route")).toHaveLength(1);
    });

    it("waits for the style to load before drawing them for the first time", async () => {
      stub.startLoading();
      found(createRoutes());
      await tick();

      expect(layer("maptiler-routing-route-line")).toBeUndefined();

      stub.finishLoading();
      await tick();

      expect(features("maptiler-routing-route")).toHaveLength(1);
      expect(features("maptiler-routing-alternates")).toHaveLength(2);
    });

    it("moves a new choice over at once, without waiting for the map to finish loading", async () => {
      const routes = createRoutes();

      found(routes);
      await tick();

      stub.startLoading();
      chose(routes[1]);
      await tick();

      expect(features("maptiler-routing-route").map((feature) => feature.properties?.routeIndex as number | undefined)).toEqual([1]);
    });
  });

  describe("the camera", () => {
    it("moves to the route that was chosen", () => {
      const routes = createRoutes();

      found(routes);

      expect(stub.fitBounds).toHaveLength(1);
      expect(stub.fitBounds[0].bounds).toEqual(routes[0].summary.bbox);
    });

    it("stays where it is when it was told to", () => {
      control.setOptions({ flyTo: false });
      found(createRoutes());

      expect(stub.fitBounds).toHaveLength(0);
    });
  });

  describe("selecting a place on the map", () => {
    /** A field of the panel's, deep in it as a geocoder is, saying for itself whether it waits for a click. */
    let field: HTMLElement & { handleMapClick: ReturnType<typeof vi.fn> };
    const waiting = (reverse: boolean) => field.dispatchEvent(new CustomEvent("reversetoggle", { detail: { reverse }, bubbles: true, composed: true }));
    const cursor = () => stub.container.style.cursor;

    beforeEach(() => {
      field = Object.assign(document.createElement("div"), { handleMapClick: vi.fn() });
      element.shadowRoot!.appendChild(field);
    });

    // The control takes that click, and a page with its own use for clicks on the map would act on it too.
    it("tells the page while a field waits for a click, until the click comes or the field gives up", () => {
      const heard: string[] = [];

      control.on("mappickstart", () => heard.push("start"));
      control.on("mappickend", () => heard.push("end"));

      waiting(true);
      stub.click([14.42, 50.08]);
      waiting(false);
      waiting(true);
      waiting(true);
      waiting(false);

      expect(heard).toEqual(["start", "end", "start", "end"]);
    });

    it("tells the panel its fields can be filled from the map", () => {
      expect((element as MaptilerDirectionsElement).canSelectFromMap).toBe(true);
    });

    it("hands the next click to the field waiting for it, under a crosshair meanwhile", () => {
      waiting(true);

      expect(cursor()).toBe("crosshair");

      stub.click([14.42, 50.08]);

      expect(field.handleMapClick).toHaveBeenCalledExactlyOnceWith([14.42, 50.08]);
      expect(cursor()).toBe("");

      stub.click([16.6, 49.2]);

      expect(field.handleMapClick).toHaveBeenCalledOnce();
    });

    it("leaves the map's clicks alone once the field stops waiting", () => {
      waiting(true);
      waiting(false);

      expect(stub.click([14.42, 50.08])).toBe(false);
      expect(field.handleMapClick).not.toHaveBeenCalled();
      expect(cursor()).toBe("");
    });

    it("does not choose a route that happens to be under the click", async () => {
      const selectRoute = vi.spyOn(element as MaptilerDirectionsElement, "selectRoute");
      const onRoute = { layerId: "maptiler-routing-alternates-hit", features: [{ properties: { routeIndex: 1 } }] };

      found(createRoutes());
      await tick();
      waiting(true);
      stub.click([14.42, 50.08], onRoute);

      expect(field.handleMapClick).toHaveBeenCalledOnce();
      expect(selectRoute).not.toHaveBeenCalled();

      // The field has had its click, and the routes are to be chosen by clicking again.
      stub.click([14.42, 50.08], onRoute);

      expect(selectRoute).toHaveBeenCalledExactlyOnceWith(1);
    });
  });
});
