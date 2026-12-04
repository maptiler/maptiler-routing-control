/* eslint-disable @typescript-eslint/no-non-null-assertion */
import type { RoutingResponse, RoutingRoute, Map as SDKMap } from "@maptiler/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MaptilerDirectionsElement } from "../src/directions/directions";
import { MaptilerDirectionsControl } from "../src/directions/directions-control";
import type { MaptilerDirectionsControlOptions } from "../src/directions/directions-control-options";
import styles from "../src/style.css?inline";

/** Only what `onAdd` and `onRemove` ask of a map, so the placement can be looked at without one. */
function createMapStub(container: HTMLElement): SDKMap {
  return {
    telemetry: { registerModule: () => undefined },
    getSdkConfig: () => ({ primaryLanguage: { code: "en" }, apiKey: "demo" }),
    getContainer: () => container,
    on: () => ({ unsubscribe: () => undefined }),
    off: () => undefined,
  } as unknown as SDKMap;
}

describe("placement", () => {
  let page: HTMLElement;
  let mapContainer: HTMLElement;

  const add = (options: MaptilerDirectionsControlOptions) => {
    const control = new MaptilerDirectionsControl(options);
    return { control, controlElement: control.onAdd(createMapStub(mapContainer)) };
  };
  const directions = () => page.querySelector("maptiler-directions");
  const panel = () => page.querySelector<HTMLElement>(".maptiler-routing-panel");

  beforeEach(() => {
    document.body.innerHTML = `<div id="page"><div id="map"></div></div>`;
    page = document.getElementById("page")!;
    mapContainer = document.getElementById("map")!;
  });

  it("puts the panel among the map controls when asked to", () => {
    const { controlElement } = add({ placement: "control" });

    expect(controlElement.classList.contains("maplibregl-ctrl")).toBe(true);
    expect(controlElement.querySelector("maptiler-directions")).toBeTruthy();
    expect(panel()).toBeNull();
  });

  it("puts the panel inside an element of the page when given one", () => {
    const target = document.createElement("div");
    page.appendChild(target);

    const { controlElement } = add({ placement: "element", target });

    expect(target.querySelector("maptiler-directions")).toBeTruthy();
    // Nothing is wanted among the controls, so what goes there carries no classes and no contents.
    expect(controlElement.classList.length).toBe(0);
    expect(controlElement.childElementCount).toBe(0);
  });

  it.each([
    ["right", "nextElementSibling"],
    ["left", "previousElementSibling"],
  ] as const)("hangs the panel on the %s of the map", (side, sibling) => {
    add({ side });

    expect(mapContainer[sibling]).toBe(panel());
    expect(page.classList.contains("maptiler-routing-layout")).toBe(true);
    expect(page.classList.contains(`maptiler-routing-layout-${side}`)).toBe(true);
    expect(mapContainer.classList.contains("maptiler-routing-layout-map")).toBe(true);
    expect(panel()!.contains(directions())).toBe(true);
  });

  it("starts collapsed, behind a button that says what it would do", () => {
    const { controlElement } = add({});
    const button = controlElement.querySelector("button")!;

    expect(panel()!.classList.contains("maptiler-routing-panel-collapsed")).toBe(true);
    expect(panel()!.inert).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(panel()!.id);
    expect(button.getAttribute("aria-label")).toBe("Show directions");

    button.click();

    expect(panel()!.classList.contains("maptiler-routing-panel-collapsed")).toBe(false);
    expect(panel()!.inert).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.getAttribute("aria-label")).toBe("Hide directions");
  });

  it("shows the panel from the start when it cannot be collapsed", () => {
    const { controlElement } = add({ collapsible: false });

    expect(panel()!.classList.contains("maptiler-routing-panel-collapsed")).toBe(false);
    expect(controlElement.childElementCount).toBe(0);
  });

  it("leaves the page as it found it", () => {
    const { control, controlElement } = add({});

    control.onRemove();

    expect(panel()).toBeNull();
    expect(controlElement.isConnected).toBe(false);
    expect(page.className).toBe("");
    expect(mapContainer.className).toBe("");
  });
});

describe("options", () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="map"></div>`;
  });

  it("hands the panel a way of making a PDF, and takes it away again", () => {
    const createPdf = () => Promise.resolve(new Blob());
    const control = new MaptilerDirectionsControl({ createPdf });

    control.onAdd(createMapStub(document.getElementById("map")!));

    const directions = document.querySelector("maptiler-directions")!;

    expect(directions.createPdf).toBe(createPdf);

    control.setOptions({ createPdf: undefined });

    expect(directions.createPdf).toBeUndefined();
  });
});

describe("the room the panel is given", () => {
  const makeRoute = () => ({ summary: { totalTime: 3600, totalLength: 5000, bbox: [0, 0, 1, 1] }, legs: [] }) as unknown as RoutingRoute;

  /** The stylesheet a page is expected to load, since that is where the panel's room is settled. */
  async function fill(markup: string) {
    document.head.querySelector("#routing-styles")?.remove();

    const style = document.createElement("style");

    style.id = "routing-styles";
    style.textContent = styles;
    document.head.appendChild(style);
    document.body.innerHTML = markup;

    const element = document.createElement("maptiler-directions") as MaptilerDirectionsElement;

    document.querySelector("[data-host]")!.appendChild(element);
    await element.updateComplete;
    element.result = { route: makeRoute(), alternates: [makeRoute(), makeRoute()] } as unknown as RoutingResponse;
    await element.updateComplete;

    return element;
  }

  it("scrolls what will not fit in a sidebar shorter than it", async () => {
    const element = await fill(
      `<div class="maptiler-routing-layout maptiler-routing-layout-right" style="height:200px"><div data-host class="maptiler-routing-panel"></div></div>`,
    );

    element.scrollTop = 1000;

    expect({ height: element.clientHeight, scrolls: element.scrollHeight > element.clientHeight, scrolled: element.scrollTop > 0 }).toEqual({
      height: 200,
      scrolls: true,
      scrolled: true,
    });
  });

  it("keeps to a named height in a control corner, which has none of its own", async () => {
    const element = await fill(`<div style="position:absolute;top:0;left:0"><div data-host class="maplibregl-ctrl maptiler-ctrl-routing"></div></div>`);

    expect({
      maxHeight: Math.round(parseFloat(getComputedStyle(element).maxHeight)),
      scrolls: element.scrollHeight > element.clientHeight,
    }).toEqual({ maxHeight: Math.round(window.innerHeight * 0.7), scrolls: true });
  });
});

describe("beside a geocoding control", () => {
  /**
   * A corner of the map with its controls in the order given, laid out by the map's own rules for corners - each
   * control floated from the edge and starting a row of its own - and by the control's stylesheet.
   */
  const corner = (side: "left" | "right", ...controls: Array<"routing" | "geocoder">) => {
    document.head.querySelector("#corner-styles")?.remove();
    document.head.append(
      Object.assign(document.createElement("style"), {
        id: "corner-styles",
        textContent: `
          .maplibregl-ctrl { clear: both; }
          .maplibregl-ctrl-top-left, .maplibregl-ctrl-top-right { position: absolute; top: 0; }
          .maplibregl-ctrl-top-left { left: 0; }
          .maplibregl-ctrl-top-right { right: 0; }
          .maplibregl-ctrl-top-left .maplibregl-ctrl { float: left; margin: 10px 0 0 10px; }
          .maplibregl-ctrl-top-right .maplibregl-ctrl { float: right; margin: 10px 10px 0 0; }
          .maplibregl-ctrl-geocoder { width: 270px; height: 33px; }
          .maptiler-routing-toggle { width: 33px; height: 33px; }
          ${styles}
        `,
      }),
    );
    document.body.innerHTML = `<div class="maplibregl-ctrl-top-${side}">${controls
      .map((control) => `<div class="maplibregl-ctrl ${control === "routing" ? "maptiler-routing-toggle" : "maplibregl-ctrl-geocoder"}"></div>`)
      .join("")}</div>`;

    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();

    return { button: box(".maptiler-routing-toggle"), geocoder: box(".maplibregl-ctrl-geocoder") };
  };

  afterEach(() => {
    document.head.querySelector("#corner-styles")?.remove();
  });

  // The map puts a control added to a top corner after the others, and one added to a bottom corner before them.
  it("puts a geocoder right after the button in one row with it, the button on the outer side", () => {
    const right = corner("right", "routing", "geocoder");

    expect(right.geocoder.top).toBe(right.button.top);
    expect(right.geocoder.right).toBeLessThanOrEqual(right.button.left);

    const left = corner("left", "routing", "geocoder");

    expect(left.geocoder.top).toBe(left.button.top);
    expect(left.geocoder.left).toBeGreaterThanOrEqual(left.button.right);
  });

  // Floated from the edge, the later of the two could only go on the inner side - so it is left a row of its own.
  it("leaves a geocoder right before the button in a row of its own", () => {
    const { button, geocoder } = corner("right", "geocoder", "routing");

    expect(button.top).toBeGreaterThanOrEqual(geocoder.bottom);
  });
});

describe("the geocoder", () => {
  const add = () => {
    document.body.innerHTML = `<div><div id="map"></div></div>`;
    new MaptilerDirectionsControl({}).onAdd(createMapStub(document.getElementById("map")!));
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("says so when Geocoding control was not loaded, as the inputs for places would be missing without a word", () => {
    const get = customElements.get.bind(customElements);
    vi.spyOn(customElements, "get").mockImplementation((name) => (name === "maptiler-geocoder" ? undefined : get(name)));
    const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    add();

    expect(warned).toHaveBeenCalledWith(expect.stringContaining("MapTiler Geocoding control is not loaded"));
  });

  it("stays quiet when Geocoding control is there", () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    add();

    expect(warned).not.toHaveBeenCalled();
  });
});
