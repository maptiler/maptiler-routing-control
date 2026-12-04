import type { Feature, MaptilerGeocoderElement } from "@maptiler/geocoding-control/maptilersdk";
import { beforeEach, describe, expect, it } from "vitest";
import type { MaptilerDirectionsConfiguration } from "../src/directions/configuration";
import { DEFAULT_GEOCODING_TYPES } from "../src/directions/configuration";
import { $$, mount, settle, text, unmountAll } from "./support/dom";

describe("maptiler-directions-configuration", () => {
  let element: MaptilerDirectionsConfiguration;
  let reported: Array<{ type: string; detail: MaptilerDirectionsConfiguration.Config }>;

  const pick = async (index: number, lon: number, lat: number) => {
    element.updateLocation(element.locations[index].id, { center: [lon, lat] } as never);
    await settle(element);
  };
  const types = () => reported.map(({ type }) => type);
  const last = () => reported.at(-1)?.detail;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerDirectionsConfiguration>("maptiler-directions-configuration");
    reported = [];

    for (const type of ["configchange", "configvalid", "configinvalid"]) {
      element.addEventListener(type, (event) => reported.push({ type, detail: (event as CustomEvent<MaptilerDirectionsConfiguration.Config>).detail }));
    }
  });

  describe("the places", () => {
    it("opens with somewhere to go from and somewhere to go to", () => {
      expect(element.locations).toHaveLength(2);
      expect($$(element, "maptiler-geocoder")).toHaveLength(2);
    });

    it("reports a change as each is picked, and a full set once both are", async () => {
      await pick(0, 14.4, 50.1);

      expect(types()).toEqual(["configchange"]);
      expect(last()?.locations).toEqual([{ lon: 14.4, lat: 50.1 }, undefined]);

      await pick(1, 14.6, 50.3);

      expect(types()).toEqual(["configchange", "configchange", "configvalid"]);
      expect(last()?.locations).toEqual([
        { lon: 14.4, lat: 50.1 },
        { lon: 14.6, lat: 50.3 },
      ]);
    });

    it("reports what each place is called, but sends the API coordinates only", async () => {
      element.updateLocation(element.locations[0].id, { center: [15, 50], text: "Votelež" } as Feature);
      element.updateLocation(element.locations[1].id, { center: [40, 140], text: "大潟村" } as Feature);
      await settle(element);

      const change = reported.filter(({ type }) => type === "configchange").at(-1)?.detail;
      const valid = reported.filter(({ type }) => type === "configvalid").at(-1)?.detail;

      expect(change?.locations).toEqual([
        { lon: 15, lat: 50, name: "Votelež" },
        { lon: 40, lat: 140, name: "大潟村" },
      ]);
      expect(valid?.locations).toEqual([
        { lon: 15, lat: 50, name: "Votelež" },
        { lon: 40, lat: 140, name: "大潟村" },
      ]);
    });

    it("says so when a full set stops being one", async () => {
      await pick(0, 1, 1);
      await pick(1, 2, 2);
      reported = [];

      element.clearLocation(element.locations[0].id);
      await settle(element);

      expect(types()).toEqual(["configchange", "configinvalid"]);
    });

    it("adds a stop before the destination, and takes it away again", async () => {
      element.addLocation();
      await settle(element);

      expect(element.locations).toHaveLength(3);
      expect($$(element, "maptiler-geocoder")).toHaveLength(3);

      element.removeLocation(element.locations[1].id);
      await settle(element);

      expect(element.locations).toHaveLength(2);
    });

    it("keeps what was picked when the order changes", async () => {
      await pick(0, 1, 1);
      await pick(1, 2, 2);
      reported = [];

      element.locations = [...element.locations].reverse();
      await settle(element);

      expect(last()?.locations).toEqual([
        { lon: 2, lat: 2 },
        { lon: 1, lat: 1 },
      ]);
    });

    it("moves a stop by the keyboard, and says out loud where it landed", async () => {
      element.addLocation();
      await pick(0, 1, 1);
      await settle(element);

      const [firstHandle] = $$(element, ".hamburger-icon-button");

      firstHandle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
      await settle(element);

      expect(last()?.locations).toEqual([undefined, { lon: 1, lat: 1 }, undefined]);
      expect(text(element, '[role="status"]')).toBe("Moved to position 2 of 3");
      expect($$(element, ".hamburger-icon-button")[1]).toBe(firstHandle);
      expect(element.shadowRoot?.activeElement).toBe(firstHandle);
    });
  });

  describe("the kinds of place looked among", () => {
    const geocoder = () => $$<MaptilerGeocoderElement>(element, "maptiler-geocoder")[0];

    it("are the same for a search by name and for a point, countries and regions among them", () => {
      expect(geocoder().types).toEqual(DEFAULT_GEOCODING_TYPES);
      expect(geocoder().reverseGeocodingTypes).toEqual(DEFAULT_GEOCODING_TYPES);
      expect(DEFAULT_GEOCODING_TYPES).toEqual(expect.arrayContaining(["country", "region", "municipality", "address", "poi"]));
      expect(DEFAULT_GEOCODING_TYPES).not.toContain("joint_municipality");
    });

    it("are those it is told, a point going by those of a search unless told otherwise", async () => {
      element.geocodingTypes = ["municipality", "address"];
      await settle(element);

      expect(geocoder().types).toEqual(["municipality", "address"]);
      expect(geocoder().reverseGeocodingTypes).toEqual(["municipality", "address"]);

      element.reverseGeocodingTypes = ["poi"];
      await settle(element);

      expect(geocoder().types).toEqual(["municipality", "address"]);
      expect(geocoder().reverseGeocodingTypes).toEqual(["poi"]);
    });
  });

  describe("the means of transport", () => {
    it("offers all four, and starts on the car", () => {
      expect($$(element, "maptiler-routing-profile-icon").map((icon) => icon.getAttribute("profile"))).toEqual(["car", "truck", "bicycle", "pedestrian"]);
      expect(element.profile).toBe("car");
    });

    it("offers only what it was told to, in that order", async () => {
      element.profiles = ["pedestrian", "car"];
      await settle(element);

      expect($$(element, "maptiler-routing-profile-icon").map((icon) => icon.getAttribute("profile"))).toEqual(["pedestrian", "car"]);
    });

    it("moves off a means of transport it no longer offers", async () => {
      element.profile = "truck";
      await settle(element);

      element.profiles = ["bicycle", "pedestrian"];
      await settle(element);

      expect(element.profile).toBe("bicycle");
    });

    it("reports the choice along with the options that belong to it", async () => {
      await pick(0, 1, 1);
      await pick(1, 2, 2);
      reported = [];

      element.profile = "bicycle";
      await settle(element);

      expect(last()?.profile).toBe("bicycle");
      expect(last()?.profileOptions).toHaveProperty("type");
    });
  });

  describe("the departure time", () => {
    it("is left out while the journey starts now", async () => {
      await pick(0, 1, 1);
      await pick(1, 2, 2);

      expect(last()?.departureTime).toBeUndefined();
    });

    it("is reported as a plain local time once one is set", async () => {
      await pick(0, 1, 1);
      await pick(1, 2, 2);
      reported = [];

      element.departureTime = new Date(2026, 0, 31, 8, 5);
      await settle(element);

      expect(last()?.departureTime).toBe("2026-01-31T08:05");
    });
  });
});
