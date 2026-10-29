import { beforeEach, describe, expect, it } from "vitest";
import "../src/components/error";
import type { MaptilerRoutingError } from "../src/components/error";
import type { ApiErrorCode } from "../src/types";
import { mount, settle, text, unmountAll } from "./support/dom";

describe("maptiler-routing-error", () => {
  let element: MaptilerRoutingError;

  const show = async (code?: ApiErrorCode) => {
    element.code = code;
    await settle(element);

    return text(element);
  };

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerRoutingError>("maptiler-routing-error", { locale: "en" });
  });

  it("speaks up on its own, having arrived where nobody is looking", () => {
    expect(element.getAttribute("role")).toBe("alert");
  });

  it.each([
    ["MT_NETWORK_ERROR", "Couldn't load routes"],
    ["MT_UNCONNECTED_REGIONS", "No route between these places"],
    ["MT_KEY_INVALID", "Routing unavailable"],
  ] as const)("says what %s means", async (code, expected) => {
    expect(await show(code)).toContain(expected);
  });

  it("falls back to saying no route was found for anything it has no words for", async () => {
    expect(await show("MT_API_SOMETHING_NEW")).toContain("No routes found");
    expect(await show(undefined)).toContain("No routes found");
  });

  it("says it in the language it was given", async () => {
    element.locale = "cs";

    expect(await show("MT_UNCONNECTED_REGIONS")).toContain("Mezi těmito místy nevede žádná trasa");
  });
});
