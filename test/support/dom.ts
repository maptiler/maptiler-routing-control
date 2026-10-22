import type { LitElement } from "lit";

function isLit(node: Element): node is LitElement {
  return "updateComplete" in node;
}

function collect(root: Element | ShadowRoot, found: LitElement[] = []): LitElement[] {
  for (const node of root.querySelectorAll("*")) {
    if (isLit(node)) found.push(node);
    if (node.shadowRoot) collect(node.shadowRoot, found);
  }

  return found;
}

/**
 * Waits for an element and everything it renders to be done updating. A Lit element's own `updateComplete`
 * says nothing about its children, and a change usually travels through two or three of them, which is why
 * this settles repeatedly rather than once.
 */
export async function settle(element: Element, rounds = 3): Promise<void> {
  for (let round = 0; round < rounds; round++) {
    // A turn of the event loop, so that anything awaiting an answer has had its chance before the next round.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const pending = [element, ...(element.shadowRoot ? collect(element.shadowRoot) : []), ...collect(element)];

    await Promise.all(pending.filter(isLit).map((node) => node.updateComplete));
  }
}

/** A turn of the event loop, for work that answers in its own time rather than on an element's update. */
export function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** The element a selector finds inside a component, which is where everything a component shows lives. */
export function $<T extends Element = HTMLElement>(element: Element, selector: string): T {
  const found = element.shadowRoot?.querySelector<T>(selector) ?? element.querySelector<T>(selector);

  if (!found) throw new Error(`Nothing matched ${selector}`);

  return found;
}

export function $$<T extends Element = HTMLElement>(element: Element, selector: string): T[] {
  return [...(element.shadowRoot?.querySelectorAll<T>(selector) ?? element.querySelectorAll<T>(selector))];
}

/**
 * What a component reads as, with the whitespace of its markup taken out. What it was given takes precedence
 * over what it renders: a component whose text is handed to it through a slot keeps that text in the light,
 * where its own shadow holds nothing but the slot it goes in.
 */
export function text(element: Element, selector?: string): string {
  const target = selector ? $(element, selector) : element;
  const normalise = (value: string | null) => (value ?? "").replace(/\s+/g, " ").trim();

  return normalise(target.textContent) || normalise(target.shadowRoot?.textContent ?? "");
}

/** Puts a component on the page, ready to be looked at, and takes it off again when the test is over. */
export async function mount<T extends HTMLElement>(tag: string, properties: Partial<T> = {}): Promise<T> {
  const element = Object.assign(document.createElement(tag) as T, properties);

  document.body.appendChild(element);
  await settle(element);

  return element;
}

export function unmountAll(): void {
  document.body.innerHTML = "";
}
