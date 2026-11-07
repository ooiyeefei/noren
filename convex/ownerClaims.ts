import { v } from "convex/values";
import { api } from "./_generated/api";
import { query, internalQuery } from "./_generated/server";
import { mutation } from "./lib/gate";
import { requirePerson, requireRole } from "./lib/auth";
import { checkablePlace } from "./lib/access";
import { appError } from "./lib/errors";
import { limitContribution } from "./lib/rateLimit";
import { regionConfig } from "./lib/region";
import { isPublicPageUrl } from "../src/lib/security/outbound";
import { claimMethod } from "./tables/ownerClaims";
import schema from "./schema";

export const request = mutation({
  args: { placeId: v.id("place"), role: v.union(v.literal("owner"), v.literal("manager")), method: claimMethod, proofAddress: v.string(), note: v.string() },
  returns: v.id("ownerClaim"),
  handler: async (ctx, args) => {
    const { person, place } = await checkablePlace(ctx, args.placeId);
    if (!regionConfig(place.regionId).ownerClaims.enabled) throw appError("forbidden", "claims are closed");
    if ((place.kind ?? "business") !== "business") throw appError("invalid_input", "only businesses can be claimed");
    if (args.note.length > 1000 || args.proofAddress.length > 500) throw appError("invalid_input", "proof is too long");
    if (args.method === "code") {
      let valid = false;
      try { valid = isPublicPageUrl(new URL(args.proofAddress)); } catch { /* invalid URL */ }
      if (!valid) throw appError("invalid_input", "use a public HTTPS address");
    } else if (!args.note.trim()) throw appError("invalid_input", "describe how a steward can contact the shop");
    const open = await ctx.db.query("ownerClaim").withIndex("by_personId_and_placeId_and_status", q => q.eq("personId", person._id).eq("placeId", args.placeId).eq("status", "waiting")).first();
    if (open) throw appError("conflict", "a claim is already waiting");
    await limitContribution(ctx, person, "claim", place.regionId);
    const now = Date.now();
    return await ctx.db.insert("ownerClaim", { ...args, personId: person._id, regionId: place.regionId, status: "waiting", code: `NOREN-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`, createdAt: now, updatedAt: now });
  },
});
export const mine = query({
  args: { placeId: v.optional(v.id("place")) }, returns: v.array(schema.doc("ownerClaim")),
  handler: async (ctx, { placeId }) => {
    const person = await requirePerson(ctx);
    return await ctx.db.query("ownerClaim").withIndex("by_personId_and_placeId_and_status", q => placeId ? q.eq("personId", person._id).eq("placeId", placeId) : q.eq("personId", person._id)).order("desc").take(100);
  },
});
export const withdraw = mutation({
  args: { claimId: v.id("ownerClaim") }, returns: v.null(),
  handler: async (ctx, { claimId }) => {
    const person = await requirePerson(ctx); const claim = await ctx.db.get("ownerClaim", claimId);
    if (!claim || claim.personId !== person._id) throw appError("not_found", "claim not found");
    if (claim.status !== "waiting") throw appError("conflict", "claim is no longer waiting");
    await ctx.db.patch("ownerClaim", claimId, { status: "withdrawn", updatedAt: Date.now() }); return null;
  },
});
export const waiting = query({
  args: { regionId: v.string() }, returns: v.array(v.object({ claim: schema.doc("ownerClaim"), name: v.string(), placeName: v.string() })),
  handler: async (ctx, { regionId }) => {
    await requireRole(ctx, ["steward"]);
    const rows = await ctx.db.query("ownerClaim").withIndex("by_regionId_and_status", q => q.eq("regionId", regionId).eq("status", "waiting")).take(100);
    return await Promise.all(rows.map(async claim => {
      const person = await ctx.db.get("person", claim.personId);
      const names = await ctx.db.query("placeName").withIndex("by_placeId_and_lang", q => q.eq("placeId", claim.placeId)).take(20);
      return { claim, name: person?.displayName ?? "", placeName: [names.find(n => n.lang === "en")?.value, names.find(n => n.lang === "ja")?.value].filter(Boolean).join(" · ") };
    }));
  },
});
export const proof = internalQuery({
  args: { claimId: v.id("ownerClaim") }, returns: schema.doc("ownerClaim"),
  handler: async (ctx, { claimId }) => {
    await requireRole(ctx, ["steward"]); const claim = await ctx.db.get("ownerClaim", claimId);
    if (!claim || claim.status !== "waiting" || claim.method !== "code") throw appError("conflict", "no code to check");
    return claim;
  },
});
export const review = mutation({
  args: { claimId: v.id("ownerClaim"), approve: v.boolean() }, returns: v.null(),
  handler: async (ctx, { claimId, approve }) => {
    const steward = await requireRole(ctx, ["steward"]); const claim = await ctx.db.get("ownerClaim", claimId);
    if (!claim || claim.status !== "waiting") throw appError("conflict", "claim is no longer waiting");
    if (claim.personId === steward._id) throw appError("forbidden", "another steward must review your claim");
    if (approve) {
      const person = await ctx.db.get("person", claim.personId);
      if (!person) throw appError("not_found", "person not found");
      if (person.role === "user") await ctx.runMutation(api.people.setRole, { personId: person._id, role: "business_owner" });
      await ctx.runMutation(api.places.attachOwner, { placeId: claim.placeId, personId: person._id });
    }
    await ctx.db.patch("ownerClaim", claimId, { status: approve ? "approved" : "declined", reviewedBy: steward._id, updatedAt: Date.now() }); return null;
  },
});
