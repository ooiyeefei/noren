import { v } from "convex/values";
import { aiConfig } from "../src/lib/ai/config";
import { isoWeekday, isoWeekKey, previousWeekKey, recentSuggestions } from "../src/lib/draw";
import { MAP_PLACE_LIMIT } from "../src/lib/domain/constants";
import { cellsAround } from "../src/lib/geo/geohash";
import { distanceMetres } from "../src/lib/overture/dedupe";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, query, type QueryCtx } from "./_generated/server";
import { isPublicSafeClaim, publicStoriesAllowed } from "./lib/access";
import { currentPerson } from "./lib/auth";
import { appError } from "./lib/errors";
import { internalMutation } from "./lib/gate";
import { readHasPublishedPage } from "./lib/mapCopies";
import { isPublicRealPlace, pinOf } from "./lib/publicPool";
import { consumeRateLimit } from "./lib/rateLimit";
import { enabledRegionIds, regionConfig, tripSwitch } from "./lib/region";
import { readTripStops, tripFactsFor, tripStopDetails } from "./lib/tripStops";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const limits = { plan: [30, 300], interpret: [5, 40] } as const;

export function canOpenTrips(person: Pick<Doc<"person">, "trials">, mode = tripSwitch()): boolean {
  return mode === "open" || (mode === "trial" && person.trials?.includes("trip") === true);
}

export async function requireTrip(ctx: QueryCtx): Promise<Doc<"person">> {
  const mode = tripSwitch();
  if (mode === "off") throw appError("not_found", "Not found");
  const person = await currentPerson(ctx);
  if (person === null && mode === "open") throw appError("unauthenticated", "sign in to continue");
  if (person === null || !canOpenTrips(person, mode)) throw appError("not_found", "Not found");
  return person;
}

export const begin = internalMutation({
  args: { kind: v.union(v.literal("plan"), v.literal("interpret")) },
  returns: v.null(),
  handler: async (ctx, { kind }) => {
    const person = await requireTrip(ctx);
    if (kind === "interpret" && !aiConfig("plan", process.env).ok) {
      throw appError("conflict", "trip interpretation is unavailable");
    }
    const now = Date.now();
    const [minute, day] = limits[kind];
    for (const [window, limit, windowMs] of [
      ["minute", minute, MINUTE_MS],
      ["day", day, DAY_MS],
    ] as const) {
      const result = await consumeRateLimit(ctx, {
        key: `trip:${kind}:${window}:${person._id}`,
        limit,
        windowMs,
        now,
      });
      if (!result.ok) throw appError("rate_limited", "too many trip requests just now");
    }
    return null;
  },
});

type LocatedPlace = { place: Doc<"place">; pin: { lat: number; lng: number } };

const coordinates = v.object({ lat: v.number(), lng: v.number() });
const anchorValidator = v.object({ near: coordinates, withinMetres: v.number() });
const candidateValidator = v.object({
  placeId: v.id("place"),
  slug: v.string(),
  category: v.optional(v.string()),
  pin: coordinates,
  confirmed: v.boolean(),
  hasStory: v.boolean(),
  recentSuggestions: v.number(),
  cautions: v.array(v.string()),
  facts: v.array(
    v.object({
      key: v.string(),
      value: v.union(v.literal("yes"), v.literal("no")),
      basis: v.union(v.literal("member"), v.literal("post")),
      day: v.string(),
      factId: v.string(),
    }),
  ),
});

async function exposureFor(ctx: QueryCtx, now: number, offsetHours: number) {
  const read = async (week: string) => {
    const rows = await ctx.db
      .query("placeExposure")
      .withIndex("by_weekKey_and_placeId", (q) => q.eq("weekKey", week))
      .take(MAP_PLACE_LIMIT);
    return new Map(rows.map(({ placeId, count }) => [placeId, count]));
  };
  const [thisWeek, lastWeek] = await Promise.all([
    read(isoWeekKey(now, offsetHours)),
    read(previousWeekKey(now, offsetHours)),
  ]);
  const weekday = isoWeekday(now, offsetHours);
  return (id: Id<"place">) =>
    recentSuggestions(
      { thisWeek: thisWeek.get(id) ?? 0, lastWeek: lastWeek.get(id) ?? 0 },
      weekday,
    );
}

// Match the public caution checks in the connector. The trip lane cannot change that module.
async function cautionsFor(ctx: QueryCtx, place: Doc<"place">): Promise<string[]> {
  const claims = await ctx.db
    .query("claim")
    .withIndex("by_placeId_and_status", (q) => q.eq("placeId", place._id).eq("status", "published"))
    .take(50);
  return claims.flatMap((claim) =>
    claim.kind === "caution" &&
    claim.origin !== "open_text" &&
    claim.confirmedAt !== undefined &&
    claim.cautionType !== undefined &&
    isPublicSafeClaim(claim, place)
      ? [claim.cautionType]
      : [],
  );
}

/** Groups correspond to anchors in order. The action supplies time for the exposure window. */
export const candidates = internalQuery({
  args: { regionId: v.string(), anchors: v.array(anchorValidator), now: v.number() },
  returns: v.array(v.array(candidateValidator)),
  handler: async (ctx, { regionId, anchors, now }) => {
    if (
      anchors.length > 12 ||
      !Number.isFinite(now) ||
      Math.abs(now) > 8.63e15 ||
      anchors.some(
        ({ near, withinMetres }) =>
          !Number.isFinite(near.lat) ||
          Math.abs(near.lat) > 90 ||
          !Number.isFinite(near.lng) ||
          Math.abs(near.lng) > 180 ||
          !Number.isFinite(withinMetres) ||
          withinMetres < 0 ||
          withinMetres > 100_000,
      )
    )
      throw appError("invalid_input", "invalid trip anchors");
    if (anchors.length === 0 || !enabledRegionIds().includes(regionId)) {
      return anchors.map(() => []);
    }

    const expose = await exposureFor(ctx, now, regionConfig(regionId).collection.utcOffsetHours);
    const groups = anchors.map(() => new Map<Id<"place">, LocatedPlace>());
    const cellToGroups = new Map<string, number[]>();
    for (const [index, anchor] of anchors.entries()) {
      for (const cell of cellsAround(anchor.near, anchor.withinMetres)) {
        const indices = cellToGroups.get(cell) ?? [];
        indices.push(index);
        cellToGroups.set(cell, indices);
      }
    }
    for (const [cell, indices] of cellToGroups) {
      const open = indices.filter((index) => (groups[index]?.size ?? 400) < 400);
      if (open.length === 0) continue;
      const places = ctx.db
        .query("place")
        .withIndex("by_visibility_and_mapCell", (q) =>
          q.eq("visibility", "public").eq("mapCell", cell),
        );
      for await (const place of places) {
        if (place.regionId !== regionId || !isPublicRealPlace(place)) continue;
        const pin = await pinOf(ctx, place);
        if (pin === null) continue;
        for (const index of open) {
          const anchor = anchors[index];
          const group = groups[index];
          if (
            anchor &&
            group &&
            group.size < 400 &&
            distanceMetres(anchor.near, pin) <= anchor.withinMetres
          ) {
            group.set(place._id, { place, pin });
          }
        }
        if (open.every((index) => (groups[index]?.size ?? 400) >= 400)) break;
      }
    }

    const describe = async ({ place, pin }: LocatedPlace) => {
      const ownerClaimsVisible = publicStoriesAllowed(place);
      return {
        placeId: place._id,
        slug: place.slug,
        category: place.category,
        pin,
        confirmed: place.confirmedAt !== undefined,
        hasStory:
          place.hasPeopleStories === true ||
          (ownerClaimsVisible &&
            (place.hasPublishedPage ?? (await readHasPublishedPage(ctx, place._id)))),
        recentSuggestions: expose(place._id),
        cautions: ownerClaimsVisible ? await cautionsFor(ctx, place) : [],
        facts: (await tripFactsFor(ctx, place)).map(({ key, value, basis, day, factId }) => ({
          key,
          value,
          basis,
          day,
          factId,
        })),
      };
    };
    const described = new Map<Id<"place">, Awaited<ReturnType<typeof describe>>>();
    const result = [];
    for (const group of groups) {
      const entries = [];
      for (const [id, entry] of group) {
        const row = described.get(id) ?? (await describe(entry));
        described.set(id, row);
        entries.push(row);
      }
      result.push(entries);
    }
    return result;
  },
});

export const stopDetails = internalQuery({
  args: { placeIds: v.array(v.string()) },
  returns: v.array(v.union(tripStopDetails, v.null())),
  handler: async (ctx, { placeIds }) => readTripStops(ctx, placeIds),
});

export const stops = query({
  args: { placeIds: v.array(v.string()) },
  returns: v.array(v.union(tripStopDetails, v.null())),
  handler: async (ctx, { placeIds }) => {
    await requireTrip(ctx);
    return readTripStops(ctx, placeIds);
  },
});
