import { name, version } from "../../package.json";
import type { Position } from "../types.js";
import type { Route } from "./types.js";

const XML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

/** Escape anything XML would read as markup rather than as text. */
function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => XML_ESCAPES[character] ?? character);
}

/** A route as a GPX 1.1 track, which is the shape every map and watch reads a journey in. Each leg becomes a segment of its own. */
export function routeToGpx(route: Route, { routeName = "Route", time = new Date() }: { routeName?: string; time?: Date } = {}): string {
  const segments = route.legs
    .map(({ geometry }) =>
      ["    <trkseg>", ...geometry.map(([longitude, latitude]: Position) => `      <trkpt lat="${String(latitude)}" lon="${String(longitude)}" />`), "    </trkseg>"].join("\n"),
    )
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<gpx version="1.1" creator="${escapeXml(`${name} ${version}`)}" xmlns="http://www.topografix.com/GPX/1/1">`,
    "  <metadata>",
    `    <name>${escapeXml(routeName)}</name>`,
    `    <time>${time.toISOString()}</time>`,
    "  </metadata>",
    "  <trk>",
    `    <name>${escapeXml(routeName)}</name>`,
    segments,
    "  </trk>",
    "</gpx>",
    "",
  ].join("\n");
}
