/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/button";
import type { MaptilerRoutingButton } from "../src/components/button";

describe("maptiler-routing-button", () => {
  let element: MaptilerRoutingButton;

  beforeEach(async () => {
    element = document.createElement("maptiler-routing-button");
    document.body.appendChild(element);
    await element.updateComplete;
  });

  afterEach(() => {
    element.remove();
  });

  it("renders with default properties", () => {
    expect(element.selected).toBe(false);
    expect(element.disabled).toBe(false);

    const internalButton = element.shadowRoot!.querySelector("button")!;
    expect(internalButton).toBeTruthy();
    expect(internalButton.disabled).toBe(false);
  });

  it('reflects the "selected" property to an HTML attribute', async () => {
    element.selected = true;
    await element.updateComplete;

    expect(element.hasAttribute("selected")).toBe(true);
  });

  it('passes the "disabled" state down to the native button', async () => {
    element.disabled = true;
    await element.updateComplete;

    const internalButton = element.shadowRoot!.querySelector("button")!;

    expect(element.hasAttribute("disabled")).toBe(true);
    expect(internalButton.disabled).toBe(true);
  });

  it("bubbles up click events when clicked", () => {
    const clickHandler = vi.fn();
    element.addEventListener("click", clickHandler);

    const internalButton = element.shadowRoot!.querySelector("button")!;
    internalButton.click();

    expect(clickHandler).toHaveBeenCalledOnce();
  });

  it("does not fire click events when disabled", async () => {
    const clickHandler = vi.fn();
    element.addEventListener("click", clickHandler);

    element.disabled = true;
    await element.updateComplete;

    const internalButton = element.shadowRoot!.querySelector("button")!;
    internalButton.click();

    expect(clickHandler).not.toHaveBeenCalled();
  });

  it("renders slots correctly", async () => {
    element.remove();
    element = document.createElement("maptiler-routing-button");
    element.innerHTML = `<span slot="icon-start">🚀</span>Submit`;
    document.body.appendChild(element);

    await element.updateComplete;

    const icon = element.querySelector("span");

    const iconStartSlot = element.shadowRoot!.querySelector('slot[name="icon-start"]') as HTMLSlotElement | null;
    const defaultSlot = element.shadowRoot!.querySelector("slot:not([name])") as HTMLSlotElement | null;
    const iconEndSlot = element.shadowRoot!.querySelector('slot[name="icon-end"]') as HTMLSlotElement | null;

    expect(iconStartSlot).toBeInstanceOf(HTMLSlotElement);
    expect(iconStartSlot!.assignedElements()).toHaveLength(1);
    expect(iconStartSlot!.assignedElements()[0]).toBe(icon);

    expect(icon).toBeInstanceOf(HTMLSpanElement);
    expect(icon!.assignedSlot).toEqual(iconStartSlot);

    expect(defaultSlot).toBeInstanceOf(HTMLSlotElement);
    expect(defaultSlot!.assignedElements()).toHaveLength(0);
    expect(defaultSlot!.assignedNodes()).toHaveLength(1);
    expect(defaultSlot!.assignedNodes()[0].textContent).toBe("Submit");

    expect(iconEndSlot).toBeInstanceOf(HTMLSlotElement);
    expect(iconEndSlot!.assignedNodes()).toHaveLength(0);
  });
});
