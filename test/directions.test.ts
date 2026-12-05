import type { MaptilerGeocoderElement } from "@maptiler/geocoding-control/maptilersdk";
import { beforeEach, describe, expect, it } from "vitest";
import type { MaptilerDirectionsConfiguration } from "../src/directions/configuration";
import "../src/directions/directions";
import type { MaptilerDirectionsElement } from "../src/directions/directions";
import type { MaptilerDirectionsRouteDetail } from "../src/directions/route-detail";
import { stubRouting, stubRoutingError, stubRoutingNetworkError } from "./support/api";
import { $, $$, mount, settle, text, unmountAll } from "./support/dom";
import { createRoutes } from "./support/fixtures";

describe("maptiler-directions", () => {
  let element: MaptilerDirectionsElement;
  let configuration: MaptilerDirectionsConfiguration;
  let restore: () => void = () => undefined;

  /** Fills the form in, which is what sets a route being looked for in motion. */
  const pickPlaces = async () => {
    const [from, to] = configuration.locations;

    configuration.updateLocation(from.id, { center: [14.4, 50.1] } as never);
    configuration.updateLocation(to.id, { center: [14.6, 50.3] } as never);
    await settle(element);
  };

  beforeEach(async () => {
    unmountAll();
    restore();
    element = await mount<MaptilerDirectionsElement>("maptiler-directions");
    configuration = $<MaptilerDirectionsConfiguration>(element, "maptiler-directions-configuration");
    await settle(configuration);
  });

  it("shows the form and nothing else to begin with", () => {
    expect($$(element, "maptiler-directions-route-tile")).toHaveLength(0);
    expect($$(element, "maptiler-routing-skeleton")).toHaveLength(0);
    expect($$(element, "maptiler-routing-error")).toHaveLength(0);
  });

  it("asks for a route once there are two places, and shows what comes back", async () => {
    const routes = createRoutes();
    const stub = stubRouting(routes);

    restore = stub.restore;
    await pickPlaces();

    expect(stub.requests).toHaveLength(1);
    expect($$(element, "maptiler-directions-route-tile")).toHaveLength(3);
    expect(element.routes).toEqual(routes);
  });

  it("stands the results in for the waiting while it asks", async () => {
    const stub = stubRouting(createRoutes(), { defer: true });

    restore = stub.restore;
    await pickPlaces();

    expect($$(element, "maptiler-routing-skeleton")).toHaveLength(3);
    expect(text(element, '[role="status"]')).toBe("Loading");

    stub.release();
    await settle(element);

    expect($$(element, "maptiler-routing-skeleton")).toHaveLength(0);
    expect(text(element, '[role="status"]')).toBe("");
  });

  it("tells whoever is listening what it found and what it chose", async () => {
    const routes = createRoutes();

    restore = stubRouting(routes).restore;

    const heard: string[] = [];

    element.addEventListener("routeschange", () => heard.push("routeschange"));
    element.addEventListener("routeselect", () => heard.push("routeselect"));
    await pickPlaces();

    // The results arrive with a route already chosen, and are reported in that order.
    expect(heard).toEqual(["routeschange", "routeselect"]);
    // Compared by value: what comes back has been over the wire, so it is not the very object handed in.
    expect(element.selectedRoute).toEqual(routes[0]);
  });

  it("tells whoever is listening what it asks for, before it hears back", async () => {
    restore = stubRouting(createRoutes()).restore;

    const heard: Array<{ type: string; detail: unknown }> = [];

    for (const type of ["routesrequest", "routeschange"]) {
      element.addEventListener(type, (event) => heard.push({ type, detail: (event as CustomEvent).detail }));
    }
    await pickPlaces();

    expect(heard.map(({ type }) => type)).toEqual(["routesrequest", "routeschange"]);
    expect((heard[0].detail as MaptilerDirectionsElement.RoutesRequest).request).toMatchObject({
      profile: "car",
      locations: [
        { lon: 14.4, lat: 50.1 },
        { lon: 14.6, lat: 50.3 },
      ],
      response: { units: "km", alternates: 2 },
    });
  });

  it("tells whoever is listening when the API refuses, with its code and its words", async () => {
    restore = stubRoutingError("MT_UNCONNECTED_REGIONS").restore;

    const heard: MaptilerDirectionsElement.RoutesError[] = [];

    element.addEventListener("routeserror", (event) => heard.push((event as MaptilerDirectionsElement.RoutesErrorEvent).detail));
    await pickPlaces();

    expect(heard).toEqual([{ code: "MT_UNCONNECTED_REGIONS", message: "MT_UNCONNECTED_REGIONS" }]);
  });

  it("tells whoever is listening when nothing answers at all", async () => {
    restore = stubRoutingNetworkError().restore;

    const heard: MaptilerDirectionsElement.RoutesError[] = [];

    element.addEventListener("routeserror", (event) => heard.push((event as MaptilerDirectionsElement.RoutesErrorEvent).detail));
    await pickPlaces();

    expect(heard).toEqual([{ code: "MT_NETWORK_ERROR", message: "Failed to fetch" }]);
  });

  it("tells whoever is listening when a route's detail opens, and when it closes again", async () => {
    const routes = createRoutes();

    restore = stubRouting(routes).restore;
    await pickPlaces();

    const heard: Array<{ type: string; detail: unknown }> = [];

    for (const type of ["routedetailopen", "routedetailclose"]) {
      element.addEventListener(type, (event) => heard.push({ type, detail: (event as CustomEvent).detail }));
    }

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);
    $(element, "maptiler-directions-route-detail").dispatchEvent(new CustomEvent("back"));
    await settle(element);

    expect(heard).toEqual([
      { type: "routedetailopen", detail: { route: routes[0] } },
      { type: "routedetailclose", detail: null },
    ]);
  });

  it("marks the chosen route among the results", async () => {
    const routes = createRoutes();

    restore = stubRouting(routes).restore;
    await pickPlaces();

    element.selectRoute(2);
    await settle(element);

    expect($$(element, "maptiler-directions-route-tile").map((tile) => tile.hasAttribute("selected"))).toEqual([false, false, true]);
  });

  it("opens the route in detail, and comes back to the results", async () => {
    restore = stubRouting(createRoutes()).restore;
    await pickPlaces();

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);

    expect($$(element, "maptiler-directions-route-detail")).toHaveLength(1);
    expect($$(element, "maptiler-directions-configuration")).toHaveLength(0);

    $(element, "maptiler-directions-route-detail").dispatchEvent(new CustomEvent("back"));
    await settle(element);

    expect($$(element, "maptiler-directions-route-detail")).toHaveLength(0);
    expect($$(element, "maptiler-directions-route-tile")).toHaveLength(3);
  });

  it("leaves the detail when the route it was showing is no longer the chosen one", async () => {
    restore = stubRouting(createRoutes()).restore;
    await pickPlaces();

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);
    element.selectRoute(1);
    await settle(element);

    expect($$(element, "maptiler-directions-route-detail")).toHaveLength(0);
  });

  it.each([
    ["language", (element: MaptilerDirectionsElement) => (element.locale = "de")],
    ["distance unit", (element: MaptilerDirectionsElement) => (element.distanceUnit = "mi")],
  ])("leaves the detail when a change of %s asks for the routes again, and stays out once they come back", async (_, change) => {
    const routes = createRoutes();

    restore = stubRouting(routes).restore;
    await pickPlaces();

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);

    restore();

    const stub = stubRouting(routes, { defer: true });
    const heard: string[] = [];

    restore = stub.restore;

    for (const type of ["routedetailopen", "routedetailclose"]) {
      element.addEventListener(type, () => heard.push(type));
    }

    change(element);
    await settle(element);

    // While the routes are asked for again, the form is back, with nothing yet to show in detail.
    expect($$(element, "maptiler-directions-route-detail")).toHaveLength(0);
    expect($$(element, "maptiler-directions-configuration")).toHaveLength(1);
    expect(heard).toEqual(["routedetailclose"]);

    stub.release();
    await settle(element);

    expect($$(element, "maptiler-directions-route-detail")).toHaveLength(0);
    expect($$(element, "maptiler-directions-route-tile")).toHaveLength(3);
    expect(heard).toEqual(["routedetailclose"]);
  });

  it("tells the detail what the route is called, by the places it runs between", async () => {
    restore = stubRouting(createRoutes()).restore;

    const [from, to] = configuration.locations;

    configuration.updateLocation(from.id, { center: [15.06, 50.77], text: "Liberec" } as never);
    configuration.updateLocation(to.id, { center: [15.17, 50.72], text: "Jablonec nad Nisou" } as never);
    await settle(element);

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);

    expect($<MaptilerDirectionsRouteDetail>(element, "maptiler-directions-route-detail").name).toBe("Liberec – Jablonec nad Nisou");
  });

  it("hands the detail its way of making a PDF", async () => {
    const createPdf = () => Promise.resolve(new Blob());

    restore = stubRouting(createRoutes()).restore;
    element.createPdf = createPdf;
    await pickPlaces();

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);

    expect($<MaptilerDirectionsRouteDetail>(element, "maptiler-directions-route-detail").createPdf).toBe(createPdf);
  });

  it("leaves the route unnamed where its places were given as coordinates", async () => {
    restore = stubRouting(createRoutes()).restore;
    await pickPlaces();

    $(element, "maptiler-directions-route-tile").dispatchEvent(new CustomEvent("innerclick"));
    await settle(element);

    expect($<MaptilerDirectionsRouteDetail>(element, "maptiler-directions-route-detail").name).toBeUndefined();
  });

  it("says what went wrong when the API refuses", async () => {
    restore = stubRoutingError("MT_UNCONNECTED_REGIONS").restore;
    await pickPlaces();

    expect(element.errorCode).toBe("MT_UNCONNECTED_REGIONS");
    expect(text(element, "maptiler-routing-error")).toContain("No route between these places");
    expect($$(element, "maptiler-directions-route-tile")).toHaveLength(0);
  });

  it("says as much when nothing answers at all", async () => {
    restore = stubRoutingNetworkError().restore;
    await pickPlaces();

    expect(element.errorCode).toBe("MT_NETWORK_ERROR");
  });

  it("hands its form the kinds of place to look among", async () => {
    element.geocodingTypes = ["address"];
    element.reverseGeocodingTypes = ["poi"];
    await settle(element);

    expect([configuration.geocodingTypes, configuration.reverseGeocodingTypes]).toEqual([["address"], ["poi"]]);
  });

  describe("the key and the session", () => {
    const geocoder = () => $<MaptilerGeocoderElement>(configuration, "maptiler-geocoder");
    /** A request for places, as the field sends it. */
    const placesRequest = () => {
      const url = new URL("https://api.maptiler.com/geocoding/Praha.json");

      geocoder().adjustUrl?.(url);

      return url;
    };

    it("looks for places and routes with the SDK's key where it was given none", async () => {
      const stub = stubRouting(createRoutes());

      restore = stub.restore;
      await pickPlaces();

      expect(stub.urls[0].searchParams.get("key")).toBe("test-key");
      expect(geocoder().apiKey).toBe("test-key");
    });

    it("looks for them with the key it was given instead", async () => {
      const stub = stubRouting(createRoutes());

      restore = stub.restore;
      element.apiKey = "own-key";
      await pickPlaces();

      expect(stub.urls[0].searchParams.get("key")).toBe("own-key");
      expect(geocoder().apiKey).toBe("own-key");
    });

    it("looks for them in the session where the SDK has one", async () => {
      const stub = stubRouting(createRoutes());

      restore = stub.restore;
      await pickPlaces();

      expect(stub.urls[0].searchParams.has("mtsid")).toBe(true);
      expect(placesRequest().searchParams.has("mtsid")).toBe(true);
    });

    it("leaves the session out when told to, though the SDK has one", async () => {
      const stub = stubRouting(createRoutes());

      restore = stub.restore;
      element.session = false;
      await pickPlaces();

      expect(stub.urls[0].searchParams.has("mtsid")).toBe(false);
      expect(placesRequest().searchParams.has("mtsid")).toBe(false);
    });
  });
});
