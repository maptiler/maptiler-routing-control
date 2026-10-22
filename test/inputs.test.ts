import { beforeEach, describe, expect, it } from "vitest";
import "../src/components/departure-time";
import type { MaptilerRoutingDepartureTime } from "../src/components/departure-time";
import "../src/components/number-input";
import type { MaptilerRoutingNumberInput } from "../src/components/number-input";
import "../src/components/toggle";
import type { MaptilerRoutingToggle } from "../src/components/toggle";
import { $, mount, settle, unmountAll } from "./support/dom";

describe("maptiler-routing-number-input", () => {
  let element: MaptilerRoutingNumberInput;

  const input = () => $<HTMLInputElement>(element, "input");
  /** The field reports on `change`, as a field does when it is left - not on every key. */
  const type = async (value: string) => {
    input().value = value;
    input().dispatchEvent(new Event("change", { bubbles: true }));
    await settle(element);
  };
  const reported = () => {
    const heard: Array<number | undefined> = [];

    element.addEventListener("change", (event) => heard.push((event as CustomEvent<{ value?: number }>).detail.value));

    return heard;
  };

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerRoutingNumberInput>("maptiler-routing-number-input", { value: 3 });
  });

  it("shows the value it was given", () => {
    expect(input().value).toBe("3");
  });

  it("reports what was typed as a number, leaving the value to whoever owns it", async () => {
    const heard = reported();

    await type("4.5");

    expect(heard).toEqual([4.5]);
    // Nothing is kept here: the field shows what it is given and says what it was told.
    expect(element.value).toBe(3);
  });

  it("reports nothing in hand when the field is emptied", async () => {
    const heard = reported();

    await type("");

    expect(heard).toEqual([undefined]);
  });

  it("passes its bounds to the field", async () => {
    element.min = 1;
    element.max = 10;
    element.step = 0.5;
    await settle(element);

    expect([input().min, input().max, input().step]).toEqual(["1", "10", "0.5"]);
  });
});

describe("maptiler-routing-toggle", () => {
  let element: MaptilerRoutingToggle;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerRoutingToggle>("maptiler-routing-toggle");
  });

  it("is a switch that can be reached by the keyboard", () => {
    expect(element.getAttribute("tabindex")).toBe("0");
    expect(element.getAttribute("aria-checked")).toBe("false");
  });

  it("turns over when pressed, and says so", async () => {
    const heard: boolean[] = [];

    element.addEventListener("change", () => heard.push(element.checked));

    element.click();
    await settle(element);

    expect(heard).toEqual([true]);
    expect(element.getAttribute("aria-checked")).toBe("true");
  });

  it("turns over on Enter and on space, and on nothing else", async () => {
    for (const key of ["Enter", " ", "a"]) {
      element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      await settle(element);
    }

    // Twice over is back where it started; the third key did nothing.
    expect(element.checked).toBe(false);
    expect(element.getAttribute("aria-checked")).toBe("false");
  });
});

describe("maptiler-routing-departure-time", () => {
  let element: MaptilerRoutingDepartureTime;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerRoutingDepartureTime>("maptiler-routing-departure-time", { locale: "en" });
  });

  it("starts on leaving now, with no moment of its own", () => {
    expect(element.departureTime).toBeUndefined();
  });

  it("reports the moment it is set to", async () => {
    const heard: Array<Date | undefined> = [];

    element.addEventListener("change", (event) => heard.push((event as CustomEvent<{ value?: Date }>).detail.value));

    element.departureTime = new Date(2026, 0, 31, 8, 5);
    await settle(element);

    expect(heard).toEqual([new Date(2026, 0, 31, 8, 5)]);
  });

  it("goes back to leaving now, and says so", async () => {
    const heard: Array<Date | undefined> = [];

    element.departureTime = new Date(2026, 0, 31, 8, 5);
    await settle(element);
    element.addEventListener("change", (event) => heard.push((event as CustomEvent<{ value?: Date }>).detail.value));

    element.departureTime = undefined;
    await settle(element);

    expect(heard).toEqual([undefined]);
  });
});
