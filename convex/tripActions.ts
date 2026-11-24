"use node";

import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";
import { v } from "convex/values";
import { createLanguageModel } from "../src/lib/ai/claim-extractor";
import { aiConfig, reportMode, toolStep } from "../src/lib/ai/config";
import {
  interpretationFields,
  interpretationReply,
  interpretTrip,
  plainInterpretation,
  validInterpretationRequest,
  type TripInterpretation,
} from "../src/lib/trip/interpret";
import { localDay } from "../src/lib/draw/time";
import { getRegionConfig } from "../src/lib/region/registry";
import { anchorsFor, planTrip, type Plan } from "../src/lib/trip";
import { parseTripRequest } from "../src/lib/trip/request";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { appError } from "./lib/errors";
import { tripStopDetails, type TripStopDetails } from "./lib/tripStops";

// Use the generated runtime references while the orchestrator owns post-wave codegen.
const { trips } = internal as unknown as FilterApi<
  ApiFromModules<{ trips: typeof import("./trips") }>,
  FunctionReference<"query" | "mutation", "internal">
>;

type TripPlanReply = { plan: Plan; seed: string; stops: (TripStopDetails | null)[] };

export const plan = action({
  args: { request: v.any(), seed: v.optional(v.string()) },
  returns: v.object({
    plan: v.any(),
    seed: v.string(),
    stops: v.array(v.union(tripStopDetails, v.null())),
  }),
  handler: async (ctx, { request: input, seed: requestedSeed }): Promise<TripPlanReply> => {
    await ctx.runMutation(trips.begin, { kind: "plan" });
    const regionId = typeof input?.regionId === "string" ? input.regionId : "";
    const region = getRegionConfig(regionId);
    if (!region) throw appError("invalid_input", "invalid trip region");
    const parsed = parseTripRequest(input, region);
    if (!parsed.ok) throw appError("invalid_input", parsed.code);
    if (requestedSeed !== undefined && (requestedSeed.length === 0 || requestedSeed.length > 128)) {
      throw appError("invalid_input", "invalid trip seed");
    }

    const { request } = parsed;
    const seed = requestedSeed ?? crypto.randomUUID();
    const now = Date.now();
    try {
      const anchors = anchorsFor(request, region);
      const groups = await ctx.runQuery(trips.candidates, { regionId, anchors, now });
      const keyOf = ({ lat, lng }: { lat: number; lng: number }, metres: number) =>
        `${lat}:${lng}:${metres}`;
      const byAnchor = new Map(
        anchors.map(({ near, withinMetres }, index) => [
          keyOf(near, withinMetres),
          groups[index] ?? [],
        ]),
      );
      const plan = planTrip(request, {
        region,
        candidates: (near, withinMetres) => byAnchor.get(keyOf(near, withinMetres)) ?? [],
        seed,
        today: localDay(now, region.collection.utcOffsetHours),
      });
      const placeIds = [
        ...new Set(
          plan.days.flatMap(({ items }) =>
            items.flatMap((item) =>
              item.kind === "stop" && "placeId" in item.place ? [item.place.placeId] : [],
            ),
          ),
        ),
      ];
      const stops = await ctx.runQuery(trips.stopDetails, { placeIds });
      return { plan, seed, stops };
    } catch {
      // Engine and database errors must not echo request or party data.
      throw appError("conflict", "the trip could not be planned");
    }
  },
});

export const interpret = action({
  args: interpretationFields,
  returns: interpretationReply,
  handler: async (ctx, request): Promise<TripInterpretation> => {
    await ctx.runMutation(trips.begin, { kind: "interpret" });
    const config = aiConfig("plan", process.env);
    if (!config.ok) throw appError("conflict", "trip interpretation is unavailable");
    if (!validInterpretationRequest(request))
      throw appError("invalid_input", "invalid trip messages");
    try {
      return await interpretTrip(request, {
        model: createLanguageModel(config.config),
        mode: reportMode(config.config),
        ...toolStep(config.config, 8000),
      });
    } catch {
      return plainInterpretation();
    }
  },
});
