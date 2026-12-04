/* eslint-disable @typescript-eslint/no-non-null-assertion */
import type { Feature, MaptilerGeocoderElement } from "@maptiler/geocoding-control/maptilersdk";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import "../src/directions/configuration";
import type { MaptilerDirectionsConfiguration } from "../src/directions/configuration";
import { $, $$, mount, settle, text, unmountAll } from "./support/dom";

describe("the options under a location field", () => {
  let element: MaptilerDirectionsConfiguration;

  const fields = () => $$(element, ".location-field");
  const options = () => $$(element, "maptiler-routing-location-options");
  const geocoder = (index: number) => $$<MaptilerGeocoderElement>(fields()[index], "maptiler-geocoder")[0];

  /** The geocoder says both of these itself, and both travel out of its shadow to the row around it. */
  const say = async (index: number, type: "featuresshow" | "featureshide") => {
    geocoder(index).dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
    await settle(element);
  };
  const focusIn = async (index: number) => {
    fields()[index].dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle(element);
  };
  const focusOut = async (index: number, relatedTarget: EventTarget | null) => {
    fields()[index].dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget }));
    await settle(element);
  };

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerDirectionsConfiguration>("maptiler-directions-configuration", { locale: "en" });
  });

  it("stays away until a field is being written in", () => {
    expect(options()).toHaveLength(0);
  });

  it("appears under the field that has the attention, and only that one", async () => {
    await focusIn(1);

    expect(options()).toHaveLength(1);
    expect(fields()[1].contains(options()[0])).toBe(true);
  });

  it("stands aside while the geocoder has places to show, and comes back when it has not", async () => {
    await focusIn(0);
    await say(0, "featuresshow");

    expect(options()).toHaveLength(0);

    await say(0, "featureshide");

    expect(options()).toHaveLength(1);
  });

  it("stays away from a field with something written in it, and comes back once it is cleared", async () => {
    await focusIn(0);
    geocoder(0).dispatchEvent(new CustomEvent("querychange", { detail: { query: "Brno", reverseCoords: false }, bubbles: true, composed: true }));
    await say(0, "featureshide");

    expect(options()).toHaveLength(0);

    geocoder(0).dispatchEvent(new CustomEvent("queryclear", { bubbles: true, composed: true }));
    await settle(element);

    expect(options()).toHaveLength(1);
  });

  it("comes back as the last of what was written is taken away", async () => {
    await focusIn(0);
    geocoder(0).dispatchEvent(new CustomEvent("querychange", { detail: { query: "B", reverseCoords: false }, bubbles: true, composed: true }));
    await settle(element);
    geocoder(0).dispatchEvent(new CustomEvent("querychange", { detail: { query: "", reverseCoords: false }, bubbles: true, composed: true }));
    await settle(element);

    expect(options()).toHaveLength(1);
  });

  it("goes when the attention goes elsewhere", async () => {
    await focusIn(0);
    await focusOut(0, document.body);

    expect(options()).toHaveLength(0);
  });

  // The geocoder reports losing focus whatever it was lost to, so this is the case that tells a click on the
  // options from a click away from the field.
  it("stays while the attention moves into it", async () => {
    await focusIn(0);

    await focusOut(0, options()[0]);

    expect(options()).toHaveLength(1);
  });

  // Safari does not focus a clicked button, so focus lands on the nearest focusable element around it instead.
  it("can take the attention itself, and stays while it has it", async () => {
    geocoder(0).focus();
    await settle(element);

    options()[0].focus();
    await settle(element);

    expect(element.shadowRoot?.activeElement).toBe(options()[0]);
    expect(options()).toHaveLength(1);
  });

  it("follows the attention from one field to the next", async () => {
    await focusIn(0);
    await focusOut(0, geocoder(1));
    await focusIn(1);

    expect(options()).toHaveLength(1);
    expect(fields()[1].contains(options()[0])).toBe(true);
  });

  it("remembers which field had places to show, so another field's are not hidden by them", async () => {
    await focusIn(0);
    await say(0, "featuresshow");
    await focusOut(0, geocoder(1));
    await focusIn(1);

    expect(options()).toHaveLength(1);
    expect(fields()[1].contains(options()[0])).toBe(true);
  });

  it("is as wide as the geocoder's list of places would be, which is as wide as the field", async () => {
    element.style.width = "320px";
    await focusIn(0);

    const form = geocoder(0).shadowRoot!.querySelector("form")!.getBoundingClientRect();
    const panel = options()[0].getBoundingClientRect();
    const deleteButton = $$(element, ".delete-icon-button")[0].getBoundingClientRect();

    expect(panel.left).toBe(form.left);
    expect(panel.width).toBe(form.width);
    // The field keeps to its room, out from under the button beside it.
    expect(form.right).toBeLessThanOrEqual(deleteButton.left);
  });

  it("tells the geocoder how wide its list is", async () => {
    element.style.width = "320px";
    await focusIn(0);
    await say(0, "featuresshow");

    expect(geocoder(0).style.getPropertyValue("--feature-item-animate-width")).toBe(`${String(fields()[0].offsetWidth)}px`);
    expect(fields()[0].offsetWidth).toBeGreaterThan(0);
  });

  it("offers where the device is, and a place on the map where there is a map to pick it on", async () => {
    const offered = () => $$(options()[0], ".option").map((option) => option.textContent.trim());

    await focusIn(0);

    expect(offered()).toEqual(["My location"]);

    element.canSelectFromMap = true;
    await settle(element);

    expect(offered()).toEqual(["My location", "Select from map"]);
  });

  describe("taking a place by where it is", () => {
    const location = (index: number) => element.locations[index];
    const fieldText = (index: number) => geocoder(index).input?.value;
    const choose = async (option: ".my-location" | ".select-from-map", index = 0) => {
      await focusIn(index);
      $(options()[0], option).dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await settle(element);
    };

    beforeEach(() => {
      element.canSelectFromMap = true;
      // What the field asks about the point it is handed, to list what is there.
      vi.spyOn(globalThis, "fetch").mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ type: "FeatureCollection", features: [] }))));
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    describe("from the device", () => {
      /** The device's answer, given when the test says. */
      let answer: { position: (latitude: number, longitude: number) => void; failure: (error: Partial<GeolocationPositionError>) => void };
      let asked: MockInstance<Geolocation["getCurrentPosition"]>;

      const option = () => $(options()[0], ".my-location");
      const note = () => text(options()[0], ".option-text").replace("My location", "").trim();
      const heard = () => text(options()[0], "[role=status]");
      const unavailable = () => $(option(), "button").getAttribute("aria-disabled") === "true";
      const fail = async (code: number, message: string) => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        answer.failure({ code, message });
        await settle(element);
      };
      /** What the browser says it was told about the device, before being asked for where it is. */
      const permission = (state: PermissionState) => vi.spyOn(navigator.permissions, "query").mockResolvedValue({ state } as PermissionStatus);

      beforeEach(() => {
        asked = vi.spyOn(navigator.geolocation, "getCurrentPosition").mockImplementation((success, failure) => {
          answer = {
            position: (latitude, longitude) => {
              success({ coords: { latitude, longitude, accuracy: 10 }, timestamp: Date.now() } as GeolocationPosition);
            },
            failure: (error) => failure?.(error as GeolocationPositionError),
          };
        });
      });

      it("makes where the device is the location, and puts it in the field as coordinates", async () => {
        await choose(".my-location");
        answer.position(50.0875, 14.4213);
        await settle(element);

        expect(location(0)).toMatchObject({ lon: 14.4213, lat: 50.0875 });
        expect(fieldText(0)).toBe("50.087500, 14.421300");
      });

      // The geocoder lists the places there only while the field has focus, and does not give it focus for
      // coordinates it has looked up before.
      it("gives the field the attention, for the places there to be listed, every time", async () => {
        for (const attempt of [1, 2]) {
          await choose(".my-location");
          answer.position(50.0875, 14.4213);
          await settle(element);

          expect(geocoder(0).shadowRoot?.activeElement, `attempt ${String(attempt)}`).toBe(geocoder(0).input);

          geocoder(0).blur();
          geocoder(0).dispatchEvent(new CustomEvent("queryclear", { bubbles: true, composed: true }));
          await settle(element);
        }
      });

      it("says the device is being found, and is not asked again meanwhile", async () => {
        await choose(".my-location");

        expect(options()).toHaveLength(1);
        expect(note()).toBe("Finding your location…");
        expect(heard()).toBe("Finding your location…");

        option().dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await settle(element);

        expect(asked).toHaveBeenCalledTimes(1);
      });

      it("keeps finding the device while the attention moves about the options", async () => {
        await choose(".my-location");
        options()[0].dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
        await settle(element);
        answer.position(50.0875, 14.4213);
        await settle(element);

        expect(location(0)).toMatchObject({ lon: 14.4213, lat: 50.0875 });
      });

      it("drops the answer when the attention has moved on to another field in the meantime", async () => {
        await choose(".my-location");
        await focusIn(1);
        answer.position(50.0875, 14.4213);
        await settle(element);

        expect(location(0)).toEqual({ id: location(0).id });
        expect(fieldText(0)).toBe("");
      });

      it("leaves the location as it was when the browser refuses, and says where to allow it", async () => {
        await choose(".my-location");
        await fail(1, "User denied Geolocation");

        expect(location(0)).toEqual({ id: location(0).id });
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("device"), "User denied Geolocation");
        expect(options()).toHaveLength(1);
        expect(note()).toBe("Location is blocked in this browser. Allow it in the site settings.");
        expect(heard()).toBe("Location is blocked in this browser. Allow it in the site settings.");
        expect(unavailable()).toBe(true);

        option().dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await settle(element);

        expect(asked).toHaveBeenCalledTimes(1);
      });

      it("says so for every field once the browser refused", async () => {
        await choose(".my-location");
        permission("denied");
        await fail(1, "User denied Geolocation");
        await focusIn(1);

        expect(unavailable()).toBe(true);
      });

      // As a browser may, for a refusal not to be remembered - which only asking again tells is over.
      it("can be asked again where the browser refused without saying so beforehand", async () => {
        permission("prompt");
        await choose(".my-location");
        await fail(1, "User denied Geolocation");
        await focusIn(1);

        expect(unavailable()).toBe(false);
      });

      it("offers to try again when the device could not find itself", async () => {
        await choose(".my-location");
        await fail(3, "Timeout expired");

        expect(note()).toBe("Couldn't find your location. Try again.");
        expect(unavailable()).toBe(false);

        option().dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await settle(element);

        expect(asked).toHaveBeenCalledTimes(2);
        expect(note()).toBe("Finding your location…");
      });

      it("forgets how the last try went once the attention goes back to a field", async () => {
        await choose(".my-location");
        await fail(2, "Position unavailable");
        await focusIn(0);

        expect(note()).toBe("");
      });

      it("is greyed out from the start where the browser was already told not to say", async () => {
        permission("denied");
        await focusIn(0);

        expect(unavailable()).toBe(true);
        expect(note()).toBe("Location is blocked in this browser. Allow it in the site settings.");
      });

      it("is back once the browser was told otherwise, when the options are next opened", async () => {
        const told = permission("denied");
        await focusIn(0);
        await focusOut(0, document.body);
        told.mockResolvedValue({ state: "granted" } as PermissionStatus);
        await focusIn(0);

        expect(unavailable()).toBe(false);
        expect(note()).toBe("");
      });

      it("is left out where the page can never be told, and the options with it when that is all there was", async () => {
        vi.spyOn(window, "isSecureContext", "get").mockReturnValue(false);
        await focusIn(0);

        expect($$(options()[0], ".option").map((option) => option.textContent.trim())).toEqual(["Select from map"]);

        element.canSelectFromMap = false;
        await settle(element);

        expect(options()).toHaveLength(0);
      });
    });

    describe("from the map", () => {
      it("has the field wait for a click on the map, out of the way of the map meanwhile", async () => {
        await choose(".select-from-map", 1);

        expect(geocoder(1).reverseActive).toBe(true);
        expect(options()).toHaveLength(0);
      });

      it("makes where the click was the location, and puts it in the field as coordinates", async () => {
        await choose(".select-from-map", 1);
        geocoder(1).handleMapClick([16.6068, 49.1951]);
        await settle(element);

        expect(location(1)).toMatchObject({ lon: 16.6068, lat: 49.1951 });
        expect(fieldText(1)).toBe("49.195100, 16.606800");
        expect(geocoder(1).reverseActive).toBe(false);
      });

      it("stops waiting when the attention goes back to a field", async () => {
        await choose(".select-from-map", 1);
        await focusIn(0);

        expect(geocoder(1).reverseActive).toBe(false);
      });
    });

    // Coordinates are also what a field reports when they are written into it, which is no place picked yet.
    it("unsets a location whose field is written coordinates in, as it does for anything else written there", async () => {
      element.updateLocation(element.locations[0].id, { center: [14.4213, 50.0875], text: "Praha" } as Feature);
      await settle(element);

      geocoder(0).dispatchEvent(
        new CustomEvent("querychange", { detail: { query: "50.1, 14.4", reverseCoords: { decimalLatitude: 50.1, decimalLongitude: 14.4 } }, bubbles: true, composed: true }),
      );
      await settle(element);

      expect(location(0)).toEqual({ id: location(0).id });
    });
  });
});
