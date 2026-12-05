import { beforeEach, describe, expect, it } from "vitest";
import "../src/directions/route-tile";
import type { MaptilerDirectionsRouteTile } from "../src/directions/route-tile";
import { $, mount, settle, text, unmountAll } from "./support/dom";
import { createRoute } from "./support/fixtures";

describe("maptiler-directions-route-tile", () => {
  let element: MaptilerDirectionsRouteTile;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerDirectionsRouteTile>("maptiler-directions-route-tile", {
      route: createRoute(),
      locale: "en",
      profile: "car",
    });
  });

  it("says how long the journey takes and how far it is", () => {
    expect(text(element)).toContain("30m");
    expect(text(element)).toContain("12.3 km");
  });

  it("says when it arrives, counting from the departure", async () => {
    element.departureTime = "2026-01-31T08:00";
    await settle(element);

    expect(text(element)).toContain("8:30 AM");
  });

  it("keeps to the unit it is given", async () => {
    element.distanceUnit = "mi";
    await settle(element);

    expect(text(element)).toContain("12.3 mi");
  });

  it("mentions the tolls and the highways a car would meet", () => {
    expect(text(element)).toContain("Uses highway");
    expect(text(element)).toContain("No tolls required");
  });

  it("says nothing of either to someone on foot", async () => {
    element.profile = "pedestrian";
    await settle(element);

    expect(text(element)).not.toContain("highway");
    expect(text(element)).not.toContain("toll");
  });

  it("asks for the route when pressed, and for its detail when the detail is pressed", () => {
    const heard: string[] = [];

    element.addEventListener("outerclick", () => heard.push("outerclick"));
    element.addEventListener("innerclick", () => heard.push("innerclick"));

    $(element, ".tile").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(heard).toEqual(["outerclick"]);

    $(element, ".open-detail").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(heard).toEqual(["outerclick", "innerclick"]);
  });

  it("can be reached and pressed by the keyboard", () => {
    const heard: string[] = [];

    element.addEventListener("outerclick", () => heard.push("outerclick"));

    const tile = $(element, ".tile");

    expect(tile.getAttribute("role")).toBe("button");
    expect(tile.getAttribute("tabindex")).toBe("0");

    tile.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    tile.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));

    expect(heard).toEqual(["outerclick"]);
  });
});
