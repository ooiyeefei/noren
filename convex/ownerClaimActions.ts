"use node";
import { lookup } from "node:dns/promises";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { readProofCode } from "../src/lib/link-read/read";
export const checkCode = action({
  args: { claimId: v.id("ownerClaim") },
  returns: v.object({ found: v.boolean(), failure: v.optional(v.string()) }),
  handler: async (ctx, args): Promise<{ found: boolean; failure?: string }> => {
    const claim = await ctx.runQuery(internal.ownerClaims.proof, args);
    return await readProofCode(claim.proofAddress, claim.code, { lookup: async hostname => (await lookup(hostname, { all: true })).map(row => row.address) });
  },
});
