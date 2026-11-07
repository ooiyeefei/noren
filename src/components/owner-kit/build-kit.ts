import type { ClaimViewLike } from "@/components/owner/review";
import type { PlaceNameLike } from "@/lib/region/names";
export function buildKit(input: { names: readonly PlaceNameLike[]; claims: readonly (ClaimViewLike & { confirmedAt?: number })[]; url: string; tags: readonly string[] }) {
  const confirmed = input.claims.filter(c => c.origin === "interview" && c.confirmedAt !== undefined && (c.status === "owner_confirmed" || c.status === "published"));
  const hashtag = (value: string) => value.replace(/[^\p{L}\p{N}_]/gu, "");
  const tags = [...new Set(input.tags.map(hashtag).filter(Boolean))].map(t => `#${t}`).join(" ");
  const rows = (["en", "ja"] as const).map(lang => {
    const name = input.names.find(n => n.lang === lang)?.value ?? "";
    const statements = confirmed.map(c => c.langOriginal === lang ? c.textOriginal : c.translations.find(t => t.lang === lang)?.text).filter((t): t is string => Boolean(t));
    // Count Unicode code points, and leave room under the provider's 750-character limit.
    const description = statements.length ? Array.from([name, ...statements].filter(Boolean).join("\n\n")).slice(0, 750).join("") : "";
    return { lang, description, caption: description ? `${description}\n\n${tags}\n${input.url}` : "" };
  });
  return { rows, empty: confirmed.length === 0, aiAssisted: confirmed.some(c => c.aiAssisted), machine: confirmed.some(c => c.translations.some(t => t.origin === "machine")) };
}
