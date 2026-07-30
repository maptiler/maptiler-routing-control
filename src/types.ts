// @TODO switch x,y to lat,lng or lng,lat depending on backend response, also consider using object instead
export type BBox = [minx: number, miny: number, maxx: number, maxy: number];
export type Position = [x: number, y: number];

export interface RoutingLocation {
  id: number;
  lng?: number;
  lat?: number;
}

export type ModeOfTransport = "car" | "truck" | "bike" | "walk";
export type PinType = "pin" | "circle";
