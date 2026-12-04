import { describe, expect, it } from "vitest";
import { getLabelPositions } from "../src/directions/label-position";
import type { Position } from "../src/types";

describe("where a route's label goes", () => {
  /** Two routes alike but for a stretch past their middle, where one goes round to the south and one to the north. */
  const parting = (side: 1 | -1): Position[] => [
    [14.0, 50.0],
    [14.55, 50.0],
    [14.6, 50.0 + side * 0.03],
    [14.65, 50.0 + side * 0.03],
    [14.7, 50.0],
    [15.0, 50.0],
  ];
  const straight = (latitude = 50.0): Position[] => [
    [14.0, latitude],
    [15.0, latitude],
  ];

  it("is the middle of the line for a route on its own", () => {
    const [position] = getLabelPositions([straight()]);

    expect(position?.[0]).toBeCloseTo(14.5, 3);
    expect(position?.[1]).toBeCloseTo(50.0, 2);
  });

  it("is where each of two routes goes its own way, rather than the middle they share", () => {
    const [south, north] = getLabelPositions([parting(-1), parting(1)]);

    for (const position of [south, north]) {
      expect(position?.[0]).toBeGreaterThan(14.55);
      expect(position?.[0]).toBeLessThan(14.7);
    }
    expect(south?.[1]).toBeLessThan(49.98);
    expect(north?.[1]).toBeGreaterThan(50.02);
  });

  it("is the middle for routes alike all the way, there being nowhere better", () => {
    const positions = getLabelPositions([straight(), straight()]);

    expect(positions.map((position) => position?.[0])).toEqual([expect.closeTo(14.5, 3), expect.closeTo(14.5, 3)]);
  });

  it("is the middle of a stretch that is as far from the others all along", () => {
    const positions = getLabelPositions([straight(50.0), straight(50.01)]);

    expect(positions.map((position) => position?.[0])).toEqual([expect.closeTo(14.5, 3), expect.closeTo(14.5, 3)]);
  });

  // Routes share where they start and end, and the markers are there.
  it("keeps to the middle half of a route, however much farther apart the routes get past it", () => {
    const [position] = getLabelPositions([
      straight(),
      [
        [14.0, 50.0],
        [15.0, 50.5],
      ],
    ]);

    expect(position?.[0]).toBeGreaterThan(14.5);
    expect(position?.[0]).toBeLessThanOrEqual(14.75);
  });

  it("is nowhere for a route with no line, and leaves the others as if it were not there", () => {
    const [none, other] = getLabelPositions([[], straight()]);

    expect(none).toBeUndefined();
    expect(other?.[0]).toBeCloseTo(14.5, 3);
  });
});
