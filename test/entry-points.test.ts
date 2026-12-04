import { describe, expect, it } from "vitest";
import * as root from "../src/index";

describe("entry points", () => {
  // Runs first, before anything below loads the directions entry point.
  it("loads the building blocks from the root alone, without any control", () => {
    expect(customElements.get("maptiler-routing-button")).toBeDefined();
    expect(customElements.get("maptiler-routing-route-error-icon")).toBeDefined();

    expect(customElements.get("maptiler-directions")).toBeUndefined();
    expect(customElements.get("maptiler-directions-configuration")).toBeUndefined();
    expect("MaptilerDirectionsControl" in root).toBe(false);
  });

  it("loads the directions control from its own entry point, with what of the root its users need", async () => {
    const directions = await import("../src/directions/index");

    expect(customElements.get("maptiler-directions")).toBeDefined();
    expect(directions.DirectionsControl).toBe(directions.MaptilerDirectionsControl);

    // The same binding as the root's, not a copy: overrides made through either reach both.
    expect(directions.translationsConfig).toBe(root.translationsConfig);

    // The building blocks stay out of it.
    expect("MaptilerRoutingButton" in directions).toBe(false);
  });

  it("has no export name meaning two things, so that the UMD build can merge them all onto one global", async () => {
    const directions: Record<string, unknown> = await import("../src/directions/index");
    const shared: Record<string, unknown> = root;

    for (const name of Object.keys(directions).filter((name) => name in shared)) {
      expect(directions[name], name).toBe(shared[name]);
    }
  });
});
