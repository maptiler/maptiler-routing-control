/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MaptilerRoutingDropdown } from "../src/components/dropdown";
import "../src/directions/route-detail";
import type { MaptilerDirectionsRouteDetail } from "../src/directions/route-detail";
import { $, $$, mount, settle, text, unmountAll } from "./support/dom";
import { createRoute } from "./support/fixtures";

describe("the route detail's export menu", () => {
  let element: MaptilerDirectionsRouteDetail;
  let printed: number;

  const menu = () => $<MaptilerRoutingDropdown>(element, ".actions");
  const actions = () => $$(element, ".action");
  const press = async (index: number) => {
    actions()[index].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle(element);
  };

  beforeEach(async () => {
    unmountAll();
    printed = 0;
    vi.spyOn(window, "print").mockImplementation(() => {
      printed++;
    });
    element = await mount<MaptilerDirectionsRouteDetail>("maptiler-directions-route-detail", { route: createRoute(), locale: "en" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sits beside the heading, offering the two ways out", () => {
    expect(text(element, ".heading")).toBe("Route overview");
    expect(actions()).toHaveLength(2);
  });

  it("is a button that says what it opens", () => {
    expect(menu().getAttribute("label")).toBe("Export route");
    expect($(menu(), ".trigger-button").getAttribute("aria-expanded")).toBe("false");
    expect($$(element, '[slot="trigger"]')).toHaveLength(1);
  });

  describe("printing", () => {
    const printContainer = () => document.querySelector(".mt-routing-print");

    it("puts a copy of the route on the page, alone, and asks for the dialog", async () => {
      await press(0);

      const copy = printContainer()?.querySelector<MaptilerDirectionsRouteDetail>("maptiler-directions-route-detail") ?? undefined;

      expect(printed).toBe(1);
      expect(copy?.route).toBe(element.route);
      expect(copy?.printing).toBe(true);
      // The page is only told to stand aside while this is going on, by styles that came with it.
      const injected = [...document.querySelectorAll("style")].filter((style) => style.textContent.includes("body > *:not(.mt-routing-print)"));

      expect(injected).toHaveLength(1);
    });

    // Their layer is then the first, and holds against whatever print styles the page has of its own.
    it("puts its styles ahead of any the page has", async () => {
      const pageStyle = Object.assign(document.createElement("style"), { textContent: "@media print { body * { visibility: hidden; } }" });
      document.head.append(pageStyle);

      await press(0);

      expect(document.head.firstElementChild?.textContent).toContain("@layer mt-routing-print");
      pageStyle.remove();
    });

    it("has the copy drawn by the time it asks for the dialog, as the browser prints the page as it is then", async () => {
      let atPrint: { heading?: string; steps: number; icons: number } | undefined;

      vi.mocked(window.print).mockImplementation(() => {
        const copy = printContainer()?.querySelector<MaptilerDirectionsRouteDetail>("maptiler-directions-route-detail");
        const icons = [...(copy?.shadowRoot?.querySelectorAll("maptiler-routing-maneuver-icon") ?? [])];

        atPrint = {
          heading: copy?.shadowRoot?.querySelector(".heading")?.textContent.trim(),
          steps: copy?.shadowRoot?.querySelectorAll(".step").length ?? 0,
          icons: icons.filter((icon) => icon.shadowRoot?.querySelector("svg")).length,
        };
      });

      await press(0);

      const steps = element.route?.legs.flatMap((leg) => leg.steps ?? []).length;

      expect(atPrint).toEqual({ heading: "50.10000, 14.40000 – 50.30000, 14.60000", steps, icons: steps });
    });

    const printedCopy = () => printContainer()?.querySelector<MaptilerDirectionsRouteDetail>("maptiler-directions-route-detail") ?? undefined;

    it("leaves out of the copy what is only there to be pressed", async () => {
      await press(0);

      expect(printedCopy()?.shadowRoot?.querySelector(".back-button")).toBeNull();
      expect(printedCopy()?.shadowRoot?.querySelector(".actions")).toBeNull();
    });

    it("heads the copy with which route it is, and how long and how far it goes", async () => {
      element.name = "Liberec – Jablonec nad Nisou";
      element.distanceUnit = "mi";
      await settle(element);

      await press(0);

      const copy = printedCopy()!;

      expect(text(copy, ".heading")).toBe("Liberec – Jablonec nad Nisou");
      expect($$(copy, ".print-summary-item").map((item) => item.textContent.trim())).toEqual(["30m", "12.3 mi"]);
    });

    it("heads it by where the route starts and ends where the places have no names, as the files do", async () => {
      await press(0);

      expect(text(printedCopy()!, ".heading")).toBe("50.10000, 14.40000 – 50.30000, 14.60000");
    });

    it("takes everything of its own away once the printing is over", async () => {
      await press(0);

      window.dispatchEvent(new Event("afterprint"));

      expect(printContainer()).toBeNull();
      expect([...document.querySelectorAll("style")].some((style) => style.textContent.includes("mt-routing-print"))).toBe(false);
    });

    it("closes the menu behind it", async () => {
      menu().open = true;
      await press(0);

      expect(menu().open).toBe(false);
    });
  });

  describe("downloading", () => {
    it("hands the browser a GPX file of the route", async () => {
      const urls: string[] = [];
      const clicked: Array<{ download: string; type: string }> = [];

      vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
        const url = `blob:${String(urls.length)}`;

        urls.push(url);
        clicked.push({ download: "", type: (blob as Blob).type });

        return url;
      });
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        clicked[clicked.length - 1].download = this.download;
      });

      await press(1);

      expect(clicked).toEqual([{ download: "route.gpx", type: "application/gpx+xml" }]);
    });

    /** The file the browser was handed, read back out of the blob it was handed as. */
    const download = async () => {
      let blob: Blob | undefined;

      vi.spyOn(URL, "createObjectURL").mockImplementation((given) => {
        blob = given as Blob;

        return "blob:test";
      });
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

      await press(1);

      return new DOMParser().parseFromString((await blob?.text()) ?? "", "application/xml");
    };
    const names = (gpx: Document) => [...gpx.querySelectorAll("metadata > name, trk > name")].map((name) => name.textContent);

    it("names the file's route by the places it runs between", async () => {
      element.name = "Liberec – Jablonec nad Nisou";
      await settle(element);

      expect(names(await download())).toEqual(["Liberec – Jablonec nad Nisou", "Liberec – Jablonec nad Nisou"]);
    });

    it("names it by where it starts and ends where the places have no names", async () => {
      expect(names(await download())).toEqual(["50.10000, 14.40000 – 50.30000, 14.60000", "50.10000, 14.40000 – 50.30000, 14.60000"]);
    });

    it("closes the menu behind it", async () => {
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
      menu().open = true;

      await press(1);

      expect(menu().open).toBe(false);
    });
  });

  describe("downloading a PDF", () => {
    /** What the browser was asked to save, by the link it was asked to follow. */
    let saved: Array<{ href: string; download: string }>;

    beforeEach(() => {
      saved = [];
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        saved.push({ href: this.href, download: this.download });
      });
    });

    const offer = async (createPdf: MaptilerDirectionsRouteDetail["createPdf"]) => {
      element.createPdf = createPdf;
      await settle(element);
    };

    it("is only offered when there is a way to make one", async () => {
      await offer(() => Promise.resolve(new Blob()));

      expect(actions().map((action) => action.textContent.trim())).toEqual(["Print or download guide", "Download guide as PDF", "Download route as GPX"]);

      await offer(undefined);

      expect(actions()).toHaveLength(2);
    });

    it("makes one of the route, and hands the browser what it made", async () => {
      const pdf = new Blob(["%PDF-"], { type: "application/pdf" });
      const createPdf = vi.fn(() => Promise.resolve(pdf));
      const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:pdf");
      const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL");

      await offer(createPdf);
      await press(1);

      expect(createPdf).toHaveBeenCalledWith(element.route, expect.anything());
      expect(createObjectURL).toHaveBeenCalledWith(pdf);
      expect(saved).toEqual([{ href: "blob:pdf", download: "route.pdf" }]);
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf");
    });

    it("tells it what the route is called, and in which language and units it is shown", async () => {
      const createPdf = vi.fn(() => Promise.resolve(new Blob()));

      element.name = "Liberec – Jablonec nad Nisou";
      element.distanceUnit = "mi";
      await offer(createPdf);
      await press(1);

      expect(createPdf).toHaveBeenCalledWith(element.route, { name: "Liberec – Jablonec nad Nisou", locale: "en", distanceUnit: "mi" });
    });

    it("calls a route between unnamed places by where it starts and ends, as the GPX does", async () => {
      const createPdf = vi.fn(() => Promise.resolve(new Blob()));

      await offer(createPdf);
      await press(1);

      expect(createPdf).toHaveBeenCalledWith(element.route, expect.objectContaining({ name: "50.10000, 14.40000 – 50.30000, 14.60000" }));
    });

    it("follows an address it was given, leaving the address alone", async () => {
      const createObjectURL = vi.spyOn(URL, "createObjectURL");
      const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL");

      await offer(() => Promise.resolve("https://example.com/route.pdf"));
      await press(1);

      expect(saved).toEqual([{ href: "https://example.com/route.pdf", download: "route.pdf" }]);
      expect(createObjectURL).not.toHaveBeenCalled();
      expect(revokeObjectURL).not.toHaveBeenCalled();
    });

    it("downloads nothing when making one fails, and says why", async () => {
      const failure = new Error("No printer in sight");
      const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);

      await offer(() => Promise.reject(failure));
      await press(1);

      expect(saved).toEqual([]);
      expect(logged).toHaveBeenCalledWith(expect.stringContaining("PDF"), failure);
    });

    it("closes the menu behind it", async () => {
      await offer(() => Promise.resolve(new Blob()));
      menu().open = true;

      await press(1);

      expect(menu().open).toBe(false);
    });
  });
});
