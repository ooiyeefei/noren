import { v, type Infer } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import { appError } from "./errors";
import { readMapNames } from "./mapCopies";
import { isPublicRealPlace, nameView, pinOf } from "./publicPool";
import { enabledRegionIds } from "./region";

export const tripStopDetails = v.object({
  placeId: v.id("place"),
  slug: v.string(),
  names: v.array(nameView),
  category: v.optional(v.string()),
  pin: v.union(v.object({ lat: v.number(), lng: v.number() }), v.null()),
  confirmed: v.boolean(),
});

export type TripStopDetails = Infer<typeof tripStopDetails>;

/** Resolve in input order so a missing place leaves a null in the same position. */
export async function readTripStops(
  ctx: QueryCtx,
  placeIds: readonly string[],
): Promise<(TripStopDetails | null)[]> {
  if (placeIds.length > 84) throw appError("invalid_input", "at most 84 trip stops");
  const enabled = new Set(enabledRegionIds());
  return Promise.all(
    placeIds.map(async (placeId) => {
      const id = ctx.db.normalizeId("place", placeId);
      const place = id === null ? null : await ctx.db.get("place", id);
      if (place === null || !enabled.has(place.regionId) || !isPublicRealPlace(place)) return null;
      return {
        placeId: place._id,
        slug: place.slug,
        names: place.mapNames ?? (await readMapNames(ctx, place._id)),
        category: place.category,
        pin: await pinOf(ctx, place),
        confirmed: place.confirmedAt !== undefined,
      };
    }),
  );
}
