"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { messagesFor, type Locale } from "@/lib/i18n";
import { ownerKitMessages } from "@/lib/i18n/messages/owner-kit";
import { buildKit } from "./build-kit";
import styles from "./poster.module.css";
export function WindowPoster({ names, url }: { names: { lang: string; value: string }[]; url: string }) {
  return <article className={styles.poster} aria-label="Noren">
    <div className={styles.curtain}><span>の</span><span>れ</span><span>ん</span></div>
    <div className={styles.words}><p>NOREN</p><h2 lang="en">{names.find(n => n.lang === "en")?.value}</h2><p lang="ja" className={styles.japanese}>{names.find(n => n.lang === "ja")?.value}</p>
    <p lang="en">{ownerKitMessages.en.invitation}</p><p lang="ja">{ownerKitMessages.ja.invitation}</p>
    <QRCodeSVG value={url} size={180} level="M" marginSize={4} title={url} /><p className={styles.url}>{url}</p></div>
  </article>;
}
export function EnglishKit({ locale, input }: { locale: Locale; input: Parameters<typeof buildKit>[0] }) {
  const m = messagesFor(ownerKitMessages, locale); const kit = buildKit(input); const [feedback, setFeedback] = useState(""); const [size, setSize] = useState<"A4" | "A5">("A4");
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); setFeedback(m.copied); } catch { setFeedback(m.copyFailed); } }
  function print(value: "A4" | "A5") { setSize(value); requestAnimationFrame(() => window.print()); }
  return <section className={`${styles.kit} space-y-6`} data-paper={size}>
    <div className={styles.controls}><h2 className="font-display text-3xl">{m.kit}</h2><p className="mt-3">{m.intro}</p>{kit.aiAssisted && <p className="mt-2 text-sm">{m.ai}</p>}{kit.machine && <p className="mt-2 text-sm">{m.translation}</p>}
    {kit.empty && <p className="mt-4 rounded-xl bg-kamenozoki p-5">{m.noStatements}</p>}
    <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-2">{kit.rows.map(row => <div key={row.lang} className="min-w-0 space-y-5 rounded-xl border border-line p-5">
      <h3 className="font-display text-2xl">{row.lang === "en" ? m.english : m.japanese}</h3>
      {[{ label: m.google, text: row.description }, { label: m.instagram, text: row.caption }].map(item => <div key={item.label} className="space-y-3"><h4 className="font-semibold">{item.label}</h4><p lang={row.lang} className="min-h-20 whitespace-pre-wrap break-words text-sm leading-7">{item.text || m.unavailable}</p><Button variant="outline" disabled={!item.text} onClick={() => copy(item.text)}>{m.copy}</Button></div>)}
    </div>)}</div><p role="status">{feedback}</p><div className="my-6 flex flex-wrap items-center gap-3"><h3 className="font-display text-2xl">{m.poster}</h3><Button variant="outline" onClick={() => print("A4")}>{m.a4}</Button><Button variant="outline" onClick={() => print("A5")}>{m.a5}</Button></div></div>
    <WindowPoster names={[...input.names]} url={input.url} />
  </section>;
}
