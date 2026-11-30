import type { Profile } from "./types.js";

export const ALL_PROFILES: readonly Profile[] = ["car", "truck", "bicycle", "pedestrian"];

/** Parses a comma-separated `profiles` attribute (e.g. `"car,bicycle"`) into a `Profile[]` array. */
export const profilesConverter = {
  fromAttribute: (value: string | null): Profile[] => (value === null ? [...ALL_PROFILES] : (value.split(",").map((v) => v.trim()) as Profile[])),
  toAttribute: (value: Profile[]): string => value.join(","),
};

/**
 * Drops duplicates, keeping the given order. Throws for anything that isn't a known profile.
 */
export function normalizeProfiles(profiles: Profile[]): Profile[] {
  const seen = new Set<Profile>();
  const result: Profile[] = [];

  for (const profile of profiles) {
    if (!ALL_PROFILES.includes(profile)) {
      throw new Error(`[@maptiler/routing-control] Invalid profile "${profile}" in "profiles" - expected one of: ${ALL_PROFILES.join(", ")}.`);
    }
    if (seen.has(profile)) continue;
    seen.add(profile);
    result.push(profile);
  }

  if (result.length === 0) {
    throw new Error("[@maptiler/routing-control] `profiles` must include at least one profile.");
  }

  return result;
}
