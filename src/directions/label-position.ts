import { math } from "@maptiler/sdk";
import type { Position } from "../types.js";

/** How far along its route a label may go - the middle half, clear of the start and end the routes share. */
const FIRST_FRACTION = 0.25;
const LAST_FRACTION = 0.75;

/** Where along that stretch is tried; an odd number, for the middle itself to be one of them. */
const CANDIDATES = 25;

/** A place this much as far from the other routes as the farthest is as good a place, and the middle is better. */
const NEAR_ENOUGH = 0.9;

/** The point a fraction of a line's drawn length along it. */
function getPointAlong(positions: Position[], distances: number[], fraction: number): Position | undefined {
  const target = (distances.at(-1) ?? 0) * fraction;
  const index = distances.findIndex((distance) => distance >= target);
  if (index <= 0) return positions[0];

  const segment = distances[index] - distances[index - 1];
  if (segment === 0) return positions[index];

  return math.haversineIntermediateWgs84(positions[index - 1], positions[index], (target - distances[index - 1]) / segment);
}

/** How far a point is from a line, in degrees of latitude. */
function getDistanceToLine([longitude, latitude]: Position, line: Position[]): number {
  const scaleX = Math.cos((latitude * Math.PI) / 180);
  const toPlane = ([lon, lat]: Position) => [(lon - longitude) * scaleX, lat - latitude];
  let nearest = Infinity;

  for (let index = 0; index < line.length; index++) {
    const [ax, ay] = toPlane(line[index]);
    const [bx, by] = index + 1 < line.length ? toPlane(line[index + 1]) : [ax, ay];
    const [dx, dy] = [bx - ax, by - ay];
    const lengthSquared = dx * dx + dy * dy;
    // The point is the plane's origin, so this is how far along the segment the nearest point of it lies.
    const along = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));

    nearest = Math.min(nearest, Math.hypot(ax + along * dx, ay + along * dy));
  }

  return nearest;
}

/**
 * Where each route's label goes: where its line runs farthest from the other routes, for routes much alike not to
 * stack their labels where they run together - and of places about as far, the one nearest the middle. A route
 * that runs along the others all the way, or is the only one, has it at the middle.
 */
export function getLabelPositions(lines: Position[][]): Array<Position | undefined> {
  return lines.map((line, index) => {
    const distances = math.haversineCumulatedDistanceWgs84(line);
    const others = lines.filter((_, otherIndex) => otherIndex !== index && lines[otherIndex].length > 0);

    if (others.length === 0) return getPointAlong(line, distances, 0.5);

    const candidates = Array.from({ length: CANDIDATES }, (_, step) => {
      const fraction = FIRST_FRACTION + ((LAST_FRACTION - FIRST_FRACTION) * step) / (CANDIDATES - 1);
      const position = getPointAlong(line, distances, fraction);
      const clearance = position ? Math.min(...others.map((other) => getDistanceToLine(position, other))) : 0;

      return { fraction, position, clearance };
    });
    const farthest = Math.max(...candidates.map(({ clearance }) => clearance));

    // Where every place is as far as the farthest - none at all, for routes alike all the way - that is the middle.
    const [best] = candidates.filter(({ clearance }) => clearance >= farthest * NEAR_ENOUGH).sort((a, b) => Math.abs(a.fraction - 0.5) - Math.abs(b.fraction - 0.5));

    return best.position;
  });
}
