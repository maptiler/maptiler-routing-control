import type { ReactiveElement } from "lit";
import styles from "./print.css?inline";

/** Names the one thing on the page that is being printed; the stylesheet hides everything beside it. */
const PRINT_CLASS = "mt-routing-print";

/**
 * Resolves once an element, and every element inside it - in its shadow root as much as among its children -
 * has rendered. A Lit element only renders once it is on the page, and the elements it renders only once it has.
 */
async function whenRendered(element: Element): Promise<void> {
  const { updateComplete } = element as Partial<ReactiveElement>;

  if (updateComplete) await updateComplete;

  await Promise.all([...element.children, ...(element.shadowRoot?.children ?? [])].map(whenRendered));
}

/**
 * Prints an element on a page of its own, leaving the page it was asked from as it was.
 *
 * The element is put at the foot of the body behind styles that hide everything else from the printer - whatever
 * print styles the page has of its own - and both are taken away once the dialog is done with. Nothing of the page's own styling is touched, and nothing
 * of ours outlives the printing - which is why the styles come with the element rather than from a stylesheet
 * a page would have to carry.
 *
 * The dialog is only asked for once the element has rendered: the browser prints the page as it is at that
 * moment, so an element that has only just been put on it would print as nothing.
 */
export async function printIsolatedElement(element: HTMLElement, ownerDocument: Document = document): Promise<void> {
  const view = ownerDocument.defaultView;
  const container = ownerDocument.createElement("div");
  const style = ownerDocument.createElement("style");

  container.className = PRINT_CLASS;
  container.appendChild(element);
  style.textContent = styles;
  // Ahead of the page's own styles, for its layer to come before any of theirs - see the stylesheet.
  ownerDocument.head.prepend(style);
  ownerDocument.body.append(container);

  await whenRendered(element);

  const clean = () => {
    container.remove();
    style.remove();
    view?.removeEventListener("afterprint", clean);
  };

  view?.addEventListener("afterprint", clean);
  view?.print();

  // Not every browser says when it has finished, and one that never does would leave this behind for good.
  setTimeout(clean, 1000);
}
