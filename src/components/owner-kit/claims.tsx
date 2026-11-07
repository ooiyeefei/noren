"use client";
import region from "../../../regions/nagasaki.json";
import { useState } from "react";
import { useAction, useConvex, useConvexAuth, useMutation, useQuery } from "convex/react";
import { useDraft } from "@/components/drafts/drafts";
import { errorText } from "@/components/layout/error-text";
import { Button } from "@/components/ui/button";
import { messagesFor, type Locale } from "@/lib/i18n";
import { ownerKitMessages } from "@/lib/i18n/messages/owner-kit";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";

type Input = { role: "owner" | "manager"; method: "code" | "contact"; proofAddress: string; note: string };
const empty: Input = { role: "owner", method: "code", proofAddress: "", note: "" };
export function ClaimForm({ locale, placeId, onSend }: { locale: Locale; placeId: string; onSend(input: Input): Promise<unknown> }) {
  const m = messagesFor(ownerKitMessages, locale);
  const [draft, setDraft] = useDraft(`owner-claim:${placeId}`, empty);
  const [pending, setPending] = useState(false); const [error, setError] = useState<string>();
  const field = "min-h-11 w-full rounded-lg border border-input bg-white p-3";
  return <form className="space-y-4 rounded-xl border border-line p-5" onSubmit={async event => {
    event.preventDefault(); if (pending) return; setPending(true); setError(undefined);
    try { await onSend(draft); setDraft(empty); } catch (error) { setError(errorText(error, locale)); } finally { setPending(false); }
  }}>
    <h2 className="font-display text-2xl">{m.claim}</h2>
    <p className="text-sm text-muted-foreground">{m.privacy}</p>
    <label className="block space-y-2"><span>{m.role}</span><select className={field} value={draft.role} onChange={e => setDraft({ ...draft, role: e.target.value as Input["role"] })}><option value="owner">{m.owner}</option><option value="manager">{m.manager}</option></select></label>
    <label className="block space-y-2"><span>{m.method}</span><select className={field} value={draft.method} onChange={e => setDraft({ ...draft, method: e.target.value as Input["method"] })}><option value="code">{m.code}</option><option value="contact">{m.contact}</option></select></label>
    {draft.method === "code" && <label className="block space-y-2"><span>{m.address}</span><input className={field} type="url" required maxLength={500} value={draft.proofAddress} onChange={e => setDraft({ ...draft, proofAddress: e.target.value })} /></label>}
    <label className="block space-y-2"><span>{m.note}</span><textarea className={field} required={draft.method === "contact"} maxLength={1000} value={draft.note} onChange={e => setDraft({ ...draft, note: e.target.value })} /></label>
    {error && <p role="alert">{error}</p>}<Button disabled={pending}>{m.send}</Button>
  </form>;
}
export function ClaimStatus({ locale, claims, onWithdraw }: { locale: Locale; claims: readonly Doc<"ownerClaim">[]; onWithdraw(id: Id<"ownerClaim">): Promise<unknown> }) {
  const m = messagesFor(ownerKitMessages, locale); const [error, setError] = useState<string>(); const [busy, setBusy] = useState(false);
  return <div className="space-y-4">{claims.map(claim => <article key={claim._id} className="space-y-3 rounded-xl border border-line p-5">
    <a className="text-ai underline" href={`/${locale}/owner/${claim.placeId}`}>{m.claims}</a><p>{m[claim.status]}</p>
    {claim.status === "waiting" && <>{claim.method === "code" && <><p>{m.instructions}</p><code className="block break-all rounded bg-kamenozoki p-3">{claim.code}</code></>}<Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { await onWithdraw(claim._id); } catch (error) { setError(errorText(error, locale)); } finally { setBusy(false); } }}>{m.withdraw}</Button></>}
  </article>)}{error && <p role="alert">{error}</p>}</div>;
}
export function PlaceClaim({ locale, placeId }: { locale: Locale; placeId: string }) {
  const client = useConvex();
  return client && region.ownerClaims.enabled ? <SignedClaim locale={locale} placeId={placeId as Id<"place">} /> : null;
}
function SignedClaim({ locale, placeId }: { locale: Locale; placeId: Id<"place"> }) {
  const { isAuthenticated } = useConvexAuth();
  const person = useQuery(api.people.current, isAuthenticated ? {} : "skip");
  const claims = useQuery(api.ownerClaims.mine, person ? { placeId } : "skip");
  const request = useMutation(api.ownerClaims.request); const withdraw = useMutation(api.ownerClaims.withdraw);
  if (!person || !claims) return null;
  return <div className="space-y-4"><ClaimStatus locale={locale} claims={claims} onWithdraw={claimId => withdraw({ claimId })} />{!claims.some(c => c.status === "waiting" || c.status === "approved") && <ClaimForm locale={locale} placeId={placeId} onSend={input => request({ ...input, placeId })} />}</div>;
}
export function MyClaims({ locale }: { locale: Locale }) {
  const claims = useQuery(api.ownerClaims.mine, {}); const withdraw = useMutation(api.ownerClaims.withdraw);
  return <ClaimStatus locale={locale} claims={claims ?? []} onWithdraw={claimId => withdraw({ claimId })} />;
}
type Waiting = { claim: Doc<"ownerClaim">; name: string; placeName: string };
export function ClaimsList({ locale, rows, onCheck, onReview }: { locale: Locale; rows: readonly Waiting[]; onCheck(id: Id<"ownerClaim">): Promise<{ found: boolean; failure?: string }>; onReview(id: Id<"ownerClaim">, approve: boolean): Promise<unknown> }) {
  const m = messagesFor(ownerKitMessages, locale); const [feedback, setFeedback] = useState(""); const [busy, setBusy] = useState(false);
  async function run(work: () => Promise<string>) { setBusy(true); setFeedback(""); try { setFeedback(await work()); } catch (error) { setFeedback(errorText(error, locale)); } finally { setBusy(false); } }
  return <section className="space-y-4"><h2 className="font-display text-2xl">{m.claims}</h2>{rows.length === 0 && <p>{m.empty}</p>}{rows.map(({ claim, name, placeName }) => <article key={claim._id} className="space-y-3 rounded-xl border border-line p-5 break-words">
    <h3 className="text-xl font-semibold">{placeName}</h3><p>{name} · {m[claim.role]}</p><p>{m[claim.method]}</p><p className="whitespace-pre-wrap">{claim.note}</p>
    {claim.method === "code" && <><a className="block break-all text-ai underline" target="_blank" rel="noopener noreferrer" href={claim.proofAddress}>{claim.proofAddress}</a><code className="block break-all">{claim.code}</code></>}
    <div className="flex flex-wrap gap-2">{claim.method === "code" && <Button variant="outline" disabled={busy} onClick={() => run(async () => { const r = await onCheck(claim._id); return r.failure ? `${m.failed} (${r.failure})` : r.found ? m.found : m.missing; })}>{m.check}</Button>}
      <Button disabled={busy} onClick={() => run(async () => { await onReview(claim._id, true); return m.approved; })}>{m.approve}</Button><Button variant="outline" disabled={busy} onClick={() => run(async () => { await onReview(claim._id, false); return m.declined; })}>{m.decline}</Button></div>
  </article>)}<p role="status">{feedback}</p></section>;
}
export function StewardClaims({ locale, regionId }: { locale: Locale; regionId: string }) {
  const client = useConvex(); return client ? <ClaimsQuery locale={locale} regionId={regionId} /> : null;
}
function ClaimsQuery({ locale, regionId }: { locale: Locale; regionId: string }) {
  const rows = useQuery(api.ownerClaims.waiting, { regionId }); const check = useAction(api.ownerClaimActions.checkCode); const review = useMutation(api.ownerClaims.review);
  return <ClaimsList locale={locale} rows={rows ?? []} onCheck={claimId => check({ claimId })} onReview={(claimId, approve) => review({ claimId, approve })} />;
}
