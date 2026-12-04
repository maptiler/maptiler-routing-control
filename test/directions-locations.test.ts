/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { beforeEach, describe, expect, it } from "vitest";
import type { MaptilerDirectionsConfiguration } from "../src/directions/configuration";
import "../src/directions/directions";
import type { MaptilerDirectionsElement } from "../src/directions/directions";
import type { Location } from "../src/types";

describe("locationschange", () => {
  let element: MaptilerDirectionsElement;
  let configuration: MaptilerDirectionsConfiguration;
  let seen: Array<Array<Location | undefined>>;

  const settle = async () => {
    await configuration.updateComplete;
    await element.updateComplete;
  };
  const pick = async (index: number, lon: number, lat: number) => {
    configuration.updateLocation(configuration.locations[index]!.id, { center: [lon, lat] } as never);
    await settle();
  };

  beforeEach(async () => {
    element = document.createElement("maptiler-directions");
    document.body.appendChild(element);
    await element.updateComplete;
    configuration = element.shadowRoot!.querySelector("maptiler-directions-configuration")!;
    await configuration.updateComplete;
    seen = [];
    element.addEventListener("locationschange", (event) => seen.push((event as MaptilerDirectionsElement.LocationsChangeEvent).detail.locations));
  });

  it("says nothing when something else changes before any place is picked", async () => {
    configuration.profile = "bicycle";
    await settle();

    expect(seen).toEqual([]);
  });

  it("reports a row added before anything is picked", async () => {
    configuration.addLocation();
    await settle();

    expect(seen).toEqual([[undefined, undefined, undefined]]);
  });

  it("speaks up on the first place picked", async () => {
    await pick(0, 1, 2);
    expect(seen).toEqual([[{ lon: 1, lat: 2 }, undefined]]);
  });

  it("says nothing when something else on the form changes", async () => {
    await pick(0, 1, 2);
    seen = [];

    configuration.profile = "pedestrian";
    await settle();
    configuration.departureTime = new Date(2024, 0, 31, 8, 0);
    await settle();

    expect(seen).toEqual([]);
  });

  it("says nothing when the same coordinates are picked again", async () => {
    await pick(0, 1, 2);
    seen = [];

    await pick(0, 1, 2);

    expect(seen).toEqual([]);
  });

  // Kept one row short of a full form throughout: a complete one asks the API for a route, which is not what
  // these are about.
  it("reports an added stop, a reorder and a clear", async () => {
    configuration.addLocation();
    await settle();
    await pick(0, 1, 2);
    await pick(2, 3, 4);
    seen = [];

    configuration.addLocation();
    await settle();
    expect(seen.at(-1)).toEqual([{ lon: 1, lat: 2 }, undefined, undefined, { lon: 3, lat: 4 }]);

    configuration.locations = [...configuration.locations].reverse();
    await settle();
    expect(seen.at(-1)).toEqual([{ lon: 3, lat: 4 }, undefined, undefined, { lon: 1, lat: 2 }]);

    configuration.clearLocation(configuration.locations[0]!.id);
    configuration.clearLocation(configuration.locations[3]!.id);
    await settle();
    expect(seen.at(-1)).toEqual([undefined, undefined, undefined, undefined]);

    configuration.addLocation();
    await settle();
    expect(seen.at(-1)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
});
