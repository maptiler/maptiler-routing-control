import { beforeEach, describe, expect, it } from "vitest";
import "../src/components/dropdown";
import type { MaptilerRoutingDropdown } from "../src/components/dropdown";
import "../src/components/select";
import type { MaptilerRoutingSelect } from "../src/components/select";
import { $, $$, mount, settle, text, unmountAll } from "./support/dom";

describe("maptiler-routing-select", () => {
  let element: MaptilerRoutingSelect;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerRoutingSelect>("maptiler-routing-select", {
      options: [
        { value: "fastest", label: "Fastest" },
        { value: "shortest", label: "Shortest" },
      ],
      value: "fastest",
    });
  });

  it("shows what is chosen, and offers the rest", () => {
    expect(text(element, ".trigger-button")).toContain("Fastest");
    expect($$(element, ".option").map((option) => option.textContent.trim())).toEqual(["Shortest"]);
  });

  it("opens and closes on the button, saying which it is", async () => {
    const trigger = $(element, ".trigger-button");

    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle(element);

    expect(element.open).toBe(true);
    expect($(element, ".trigger-button").getAttribute("aria-expanded")).toBe("true");
  });

  it("takes the choice, reports it, and closes", async () => {
    const heard: string[] = [];

    element.addEventListener("change", () => heard.push(element.value));
    element.open = true;
    await settle(element);

    $(element, ".option").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle(element);

    expect(heard).toEqual(["shortest"]);
    expect(element.open).toBe(false);
    expect(text(element, ".trigger-button")).toContain("Shortest");
  });

  it("closes when the attention goes elsewhere", async () => {
    element.open = true;
    await settle(element);

    $(element, ".select-wrapper").dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body }));
    await settle(element);

    expect(element.open).toBe(false);
  });

  it("stays shut while disabled", async () => {
    element.disabled = true;
    await settle(element);

    $(element, ".trigger-button").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle(element);

    expect(element.open).toBe(false);
  });
});

describe("maptiler-routing-dropdown", () => {
  let element: MaptilerRoutingDropdown;

  beforeEach(async () => {
    unmountAll();
    element = await mount<MaptilerRoutingDropdown>("maptiler-routing-dropdown");
  });

  it("opens on the button and says so", async () => {
    $(element, ".trigger-button").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle(element);

    expect(element.open).toBe(true);
    expect($(element, ".trigger-button").getAttribute("aria-expanded")).toBe("true");
  });

  it("stays open while the attention is still inside it", async () => {
    element.open = true;
    await settle(element);

    const content = $(element, ".dropdown-content");

    element.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: content }));
    await settle(element);

    expect(element.open).toBe(true);
  });

  describe("in a component that cuts off what is past its edges", () => {
    /** A component such as the routing panel, 300px wide, with the dropdown on the side given. */
    const openIn = async (side: "left" | "right") => {
      unmountAll();
      document.body.innerHTML = `<div style="overflow: hidden; width: 300px; margin-left: 40px"></div>`;
      const host = document.body.firstElementChild as HTMLElement;
      const dropdown = document.createElement("maptiler-routing-dropdown");
      dropdown.label = "Now";
      dropdown.append(Object.assign(document.createElement("div"), { style: "width: 200px; height: 20px" }));
      host.attachShadow({ mode: "open" }).append(Object.assign(document.createElement("div"), { style: `text-align: ${side}` }));
      host.shadowRoot?.firstElementChild?.append(dropdown);
      await settle(dropdown);

      dropdown.open = true;
      await settle(dropdown);

      return { button: $(dropdown, ".trigger-button").getBoundingClientRect(), content: $(dropdown, ".dropdown-content").getBoundingClientRect() };
    };

    it("hangs from the button's right side where there is room for it", async () => {
      const { button, content } = await openIn("right");

      expect(content.right).toBe(button.right);
    });

    // From the button's right side, at the left of the component, it would reach out on the left.
    it("hangs from its left side where it would be cut off", async () => {
      const { button, content } = await openIn("left");

      expect(content.left).toBe(button.left);
    });
  });
});
