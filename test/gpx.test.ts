import { describe, expect, it } from "vitest";
import { routeToGpx } from "../src/directions/gpx";
import { createLeg, createRoute } from "./support/fixtures";

describe("routeToGpx", () => {
  const time = new Date("2026-10-26T08:00:00.000Z");

  it("writes a track of the route's geometry", () => {
    const [declaration, opening, ...rest] = routeToGpx(createRoute(), { time }).split("\n");

    expect(declaration).toBe('<?xml version="1.0" encoding="UTF-8"?>');
    expect(opening).toMatch(/^<gpx version="1\.1" creator="[^"]+" xmlns="http:\/\/www\.topografix\.com\/GPX\/1\/1">$/);
    expect(rest.join("\n")).toBe(
      [
        "  <metadata>",
        "    <name>Route</name>",
        "    <time>2026-10-26T08:00:00.000Z</time>",
        "  </metadata>",
        "  <trk>",
        "    <name>Route</name>",
        "    <trkseg>",
        '      <trkpt lat="50.1" lon="14.4" />',
        '      <trkpt lat="50.2" lon="14.5" />',
        '      <trkpt lat="50.3" lon="14.6" />',
        "    </trkseg>",
        "  </trk>",
        "</gpx>",
        "",
      ].join("\n"),
    );
  });

  it("says who made it, and that it is GPX 1.1", () => {
    const gpx = routeToGpx(createRoute());

    expect(gpx).toContain('<gpx version="1.1"');
    expect(gpx).toContain('xmlns="http://www.topografix.com/GPX/1/1"');
    expect(gpx).toContain('creator="@maptiler/routing-control');
  });

  it("gives every leg a segment of its own, a journey being broken where it stops", () => {
    const gpx = routeToGpx(
      createRoute({
        legs: [
          createLeg({ geometry: [[1, 2]] }),
          createLeg({
            geometry: [
              [3, 4],
              [5, 6],
            ],
          }),
        ],
      }),
    );

    expect(gpx.match(/<trkseg>/g)).toHaveLength(2);
    expect(gpx).toContain('<trkpt lat="2" lon="1" />');
    expect(gpx).toContain('<trkpt lat="6" lon="5" />');
  });

  it("writes positions as they are, leaving out any altitude", () => {
    const gpx = routeToGpx(createRoute({ legs: [createLeg({ geometry: [[1, 2, 300]] })] }));

    expect(gpx).toContain('<trkpt lat="2" lon="1" />');
    expect(gpx).not.toContain("<ele>");
  });

  it("writes a name that would otherwise be markup as text", () => {
    const gpx = routeToGpx(createRoute(), { routeName: 'Pub & "home" <now>' });

    expect(gpx).toContain("<name>Pub &amp; &quot;home&quot; &lt;now&gt;</name>");
  });

  it("parses as XML", () => {
    const document = new DOMParser().parseFromString(routeToGpx(createRoute()), "application/xml");

    expect(document.querySelector("parsererror")).toBeNull();
    expect(document.querySelectorAll("trkpt")).toHaveLength(3);
  });
});
