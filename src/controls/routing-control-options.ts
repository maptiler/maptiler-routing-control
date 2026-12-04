/**
 * Where the control puts its panel. Settled when the control is added to a map - changing it afterwards has no
 * effect.
 *
 * - `"sidebar"` gives the panel a container of its own beside the map, on the side `side` names. Unless
 *   `collapsible` is turned off, the panel starts hidden and the map gets a button that shows and hides it.
 * - `"element"` puts the panel inside an element of yours, named by `target`, and leaves its placing to you.
 * - `"control"` puts the panel where map controls go, in the corner `addControl` was given.
 *
 * Default: `"sidebar"`.
 */
export type MaptilerRoutingControlPlacement =
  | {
      placement?: "sidebar";

      /**
       * Which side of the map the panel is on.
       *
       * Default: `"right"`.
       */
      side?: "left" | "right";

      /**
       * Whether the panel starts hidden, with a button among the map controls to show and hide it.
       *
       * Default: `true`.
       */
      collapsible?: boolean;
    }
  | {
      placement: "element";

      /** The element the panel is put inside. */
      target: HTMLElement;
    }
  | { placement: "control" };
