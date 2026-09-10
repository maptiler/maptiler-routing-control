import type { Profile } from "./types.ts";

export const ALL_PROFILES: Profile[] = ["car", "truck", "bicycle", "pedestrian"];

/** Parses a comma-separated `profiles` attribute (e.g. `"car,bicycle"`) into a `Profile[]` array. */
export const profilesConverter = {
  fromAttribute: (value: string | null): Profile[] => (value === null ? [...ALL_PROFILES] : (value.split(",").map((v) => v.trim()) as Profile[])),
  toAttribute: (value: Profile[]): string => value.join(","),
};
