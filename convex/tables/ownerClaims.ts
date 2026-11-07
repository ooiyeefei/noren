import { defineTable } from "convex/server";
import { v } from "convex/values";
export const claimStatus = v.union(v.literal("waiting"), v.literal("approved"), v.literal("declined"), v.literal("withdrawn"));
export const claimMethod = v.union(v.literal("code"), v.literal("contact"));
export const ownerClaimTables = {
  ownerClaim: defineTable({
    placeId: v.id("place"), personId: v.id("person"), regionId: v.string(),
    status: claimStatus, role: v.union(v.literal("owner"), v.literal("manager")),
    method: claimMethod, proofAddress: v.string(), code: v.string(), note: v.string(),
    createdAt: v.number(), updatedAt: v.number(), reviewedBy: v.optional(v.id("person")),
  }).index("by_personId_and_placeId_and_status", ["personId", "placeId", "status"])
    .index("by_regionId_and_status", ["regionId", "status"]),
};
