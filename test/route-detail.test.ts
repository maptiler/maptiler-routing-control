import { beforeEach, describe, expect, it } from "vitest";
import "../src/directions/route-detail";
import type { MaptilerDirectionsRouteDetail } from "../src/directions/route-detail";
import { $, $$, mount, settle, text, unmountAll } from "./support/dom";
import { createLeg, createRoute, createStep } from "./support/fixtures";

describe("maptiler-directions-route-detail", () => {
  let element: MaptilerDirectionsRouteDetail;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerDirectionsRouteDetail>("maptiler-directions-route-detail", { locale: "en" });
  });

  it("shows nothing at all without a route", () => {
    expect(text(element)).toBe("");
  });

  it("lists every step of the way, legs and all", async () => {
    element.route = createRoute({
      legs: [createLeg({ steps: [createStep(), createStep()] }), createLeg({ steps: [createStep()] })],
    });
    await settle(element);

    expect($$(element, ".step")).toHaveLength(3);
  });

  it("says what to do, falling back to the street and then to nothing", async () => {
    element.route = createRoute({
      legs: [
        createLeg({
          steps: [
            createStep({ maneuver: { type: "turn-left", instruction: "Turn left onto Dlouhá" } }),
            createStep({ maneuver: { type: "turn-left" }, streetName: "Dlouhá" }),
            createStep({ maneuver: undefined, streetName: undefined }),
          ],
        }),
      ],
    });
    await settle(element);

    expect($$(element, ".step-instruction").map((step) => step.textContent.trim())).toEqual(["Turn left onto Dlouhá", "Dlouhá", ""]);
  });

  it("says how far each step runs, in the unit it was given", async () => {
    element.route = createRoute({ legs: [createLeg({ steps: [createStep({ length: 0.4 })] })] });
    await settle(element);

    expect(text(element, ".step-length")).toBe("400 m");

    element.distanceUnit = "mi";
    await settle(element);

    expect(text(element, ".step-length")).toBe("2,112 ft");
  });

  it("prints each step on a line, how far it runs at the end of what to do", async () => {
    element.route = createRoute({ legs: [createLeg({ steps: [createStep({ length: 0.4 })] })] });
    element.printing = true;
    await settle(element);

    const instruction = $(element, ".step-instruction").getBoundingClientRect();
    const length = $(element, ".step-length").getBoundingClientRect();
    const step = $(element, ".step").getBoundingClientRect();

    expect(length.top).toBeLessThan(instruction.bottom);
    expect(length.left).toBeGreaterThanOrEqual(instruction.right);
    expect(step.right - length.right).toBeLessThan(20);
  });

  it("offers a way back to the results", async () => {
    element.route = createRoute();
    await settle(element);

    const heard: string[] = [];

    element.addEventListener("back", () => heard.push("back"));
    $(element, ".back-button").dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(heard).toEqual(["back"]);
    expect(text(element, ".heading")).toBe("Route overview");
  });
});
