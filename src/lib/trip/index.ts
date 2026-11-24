import type { Anchor, Plan, RegionTripSettings, TripRequest, World } from "./types";

// The trip engine's public face. While the engine is being built (tasks T051 to T060) these two
// functions are placeholders with the real signatures, so the server and the pages can be written
// against them. They are replaced, not extended.

export type * from "./types";

/** Turns a validated request into a day-by-day plan. Pure: same request and world, same plan. */
export function planTrip(request: TripRequest, world: World): Plan {
  void request;
  void world;
  return { days: [], unmet: [{ what: "route", detail: "engine_not_built", choices: [] }] };
}

/** The spots the engine will ask the world about, at most 12. */
export function anchorsFor(request: TripRequest, region: RegionTripSettings): Anchor[] {
  void request;
  void region;
  return [];
}
