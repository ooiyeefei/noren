# 09. Meta's models for Noren: open weights, the Model API extras, and what counts for the hackathon

Lane: Meta's own models, both open-weight (Muse Glimmer, Muse Spark Open, Llama 4, Omnilingual ASR, Seamless, MMS, SAM 3.x, the Llama Guard and Prompt Guard classifiers, the vision encoders) and the Meta Model API models Noren does not use yet (`muse-wonder-1.0`, `muse-image-1.0`, `sam-3.1`, Muse Spark vision and audio input, realtime Muse Voice Transcribe). Also covered: what the Meta Global AI Developer Hackathon rules say counts as "use of Meta's AI", and a ranked shortlist of uses that stay inside Noren's product rules. Third-party GPU hosts (Fireworks, Baseten, Modal) are covered by a separate note; here they appear only where a primary page shows them serving a Meta model. Batch transcription and extraction background is in `05-ai-layer.md`, and live speech is in `07-live-transcription-translation.md`; this note cites "(05)" or "(07)" where it relies on them.

Access date for every fact below: **2026-11-03** (today). Prices, model lists and hackathon pages change often. Re-check before building.

## Method and caveats

- Primary sources only: dev.meta.ai docs, Hugging Face model cards and the Hugging Face model API, GitHub READMEs and data files in `facebookresearch` repos, the Cerebral Valley event page and its Official Rules page, and the Vercel AI Gateway public model API. Web search was used only to find pages. One search-result summary (about Muse Spark audio) was checked against the page it came from, and only what the page itself says is used here.
- Most pages were read through a summarising fetch tool. Where a number drives a decision (Japanese CER, prices, licences, VRAM), it was read from a raw file or an API (the Omnilingual per-language CSV, Hugging Face `api/models`, Vercel `v1/models`) where one exists.
- The hackathon **Details page** (`/e/meta-ai-developer-hackathon/details`) redirects to a login, so it was not read. The public event page and the public **Official Rules** (`/waiver`) were read in a headless browser. Anything that would only be on the Details page, Discord or the submission form is marked **UNVERIFIED**.
- Gated Hugging Face repos (`facebook/sam3.1`, `meta-models/Muse-Spark-Open-816B-A42B`) were not unlocked. Their card text was not read; their metadata (licence tag, file list, providers) came from the public API.
- No sign-up, no paid API call, no app code run. Requests were single GETs with User-Agent `Noren/0.1 (+https://noren.yooi.me)`. No email address or personal detail was put in any request. The headless browser left snapshot files in the project folder (`.playwright-mcp/`); they were deleted.
- **Effort hours in the shortlist are estimates**, not measurements. "Japanese quality" is UNVERIFIED for every model except Omnilingual ASR, the only one with a published Japanese number.

> **Update, 3 Nov 2026 (after the owner pasted the Participant Guide).** Run Glimmer on a **Modal Dedicated Endpoint** (`modal endpoint create --model meta-models/Muse-Glimmer-30B`), not through the Vercel AI Gateway.
> - Modal is one of the hackathon's three inference partners, and the credits pay for it. The gateway would route to Together, which is not a partner, and add a processor to the consent text.
> - Modal Endpoints "scale up under load and down to zero when idle", and "An Endpoint scaled to zero does not incur compute charges" (modal.com/docs/guide/dedicated-endpoints).
> - The wake-up time is not published. Glimmer therefore does the background translation check only; the live agent stays on Muse Spark at low reasoning.
> - The guide confirms Stage 1 is pass/fail on "reasonably used Meta Model API and/or Meta's open-weight models". Judging runs Thu 5 – Sun 8 Nov ET, not 4–8 Nov.
> - Baseten's hackathon slug is `meta-models/muse-spark-open-1026`.

---

## Summary table

| # | Model (exact id) | What it could do for Noren | Verdict | One line why |
|---|---|---|---|---|
| 1 | Muse Glimmer 30B (`meta-models/Muse-Glimmer-30B`; Vercel Gateway `meta/muse-glimmer-30b`) | Faster translation, round-trip translation check, faster follow-up agent | **Use (hackathon)** | Named in the Official Rules; Apache-2.0, released Aug 2026; text+image in; reachable through the Vercel AI Gateway Noren already supports; Japanese quality UNVERIFIED; upstream is Together AI, a new processor |
| 2 | SAM 3.1 on Meta Model API (`sam-3.1`) | Cut the noren (curtain) out of the owner's own storefront photo for the pin; flag people and plates in the photo | **Use (hackathon, if time)** | Named on the event page; $2.50 per 1,000 images; text, box and point prompts; nothing is generated; Noren has no photo upload yet |
| 3 | Muse Spark 1.2 audio input (`muse-spark-1.2`) | Re-listen to a short clip where Muse Voice Transcribe seems to repeat itself, and flag it for a person | **Use (small)** | Same provider and consent as today; docs say 1.3's audio is "not fully supported", so 1.2; accuracy UNVERIFIED |
| 4 | Muse Voice Transcribe realtime (`muse-voice-transcribe-1.0`, `wss://api.meta.ai/v1/asr/realtime`) | Live Japanese captions during the interview | later (or hackathon stretch) | Japanese supported, cumulative partials, same price as batch; browser auth not documented, so it likely needs a relay (UNVERIFIED) |
| 5 | Llama Prompt Guard 2 (`meta-llama/Llama-Prompt-Guard-2-86M`) | Screen transcript chunks before the follow-up agent reads them | later (optional) | 86M classifier, 512-token windows, served by HF Inference; Japanese not in its evaluated languages; Noren's agent can already do little harm |
| 6 | Muse Spark Open (`meta-models/Muse-Spark-Open-816B-A42B`; Gateway `meta/muse-spark-open`) | Same jobs as Muse Spark, on partner hosts | later | 816B MoE (42B active), Muse Model License (terms not read); served by Baseten, Fireworks, Modal, Nebius, Together at the same list price as the Meta API |
| 7 | Omnilingual ASR (`omniASR_LLM_7B_v2`, `omniASR_CTC_300M_v2`, ...) | Second Japanese transcriber | avoid (for now) | Apache-2.0, but Japanese CER **19.2** (7B LLM, v1) against Korean 5.8 and Mandarin 11.5; 40 s input limit; needs a GPU host |
| 8 | SeamlessM4T v2 / Seamless Streaming (`facebook/seamless-m4t-v2-large`, `facebook/seamless-streaming`) | Live speech translation | avoid | CC-BY-NC-4.0; 2023 models; realtime Muse Voice Transcribe covers live Japanese text on the existing provider |
| 9 | MMS (`facebook/mms-1b-all`) | ASR | avoid | CC-BY-NC-4.0; Omnilingual ASR is its Apache-2.0 successor in the same `dl.fbaipublicfiles.com/mms/` path |
| 10 | Llama 4 Scout / Maverick (`meta-llama/Llama-4-Scout-17B-16E-Instruct`, `meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8`) | General LLM | avoid | April 2025; Japanese is not in the 12 listed languages; Glimmer is newer, Apache-2.0 and named in the rules |
| 11 | Llama Guard 4 (`meta-llama/Llama-Guard-4-12B`) | Harmful-content filter | avoid | Its S1–S14 hazards are not Noren's risks (misquotation, privacy); Japanese not listed |
| 12 | `muse-image-1.0` | — | **avoid (breaks product rule)** | Generates and edits images only, with built-in web search; no understanding mode |
| 13 | `muse-wonder-1.0` | — | avoid | Preview; $4 / $20 per M tokens (3.2x / 4.7x Spark); built for long software and agent work, not short checks |
| 14 | DINOv3, Perception Encoder, PerceptionLM, V-JEPA 2, Sapiens2, MobileMoE, MoEViE, `facebook/meta-encoder` | Image or video features, embeddings | avoid (no Noren job before 5 Nov) | Several are non-commercial; `meta-encoder` (Apache-2.0, 30B, Glimmer-based) could later power search over approved quotes |

---

## 1. What counts for the hackathon

**Open-weight Meta models count; they do not have to come through the Muse API.**

- The public event page says: "Use the Muse Spark series, Muse Wonder, Muse Image and SAM 3.1 through Meta Model API, run Meta open weights models, and code faster with Muse Code coding agent." Baseten, Modal and Fireworks each offer $100 credits "to use Meta's open-weights models". [E1]
- The Official Rules say: "Participants build with Meta AI products, including Muse Spark, Glimmer, SAM 3, and any other Meta AI products identified on the Event page." Selected participants get "$150 in Meta Model API credits, valid for a 10-day development window." [E2]
- **Llama is not named** on either page. It is a Meta open-weight model, so it falls under "run Meta open weights models", but the named products are Muse Spark, Glimmer and SAM 3. Whether judges score Llama like the Muse family is UNVERIFIED. Glimmer and SAM 3.1 are the safest open-weight picks because the rules name them.

**Judging (Official Rules, verbatim headings)** [E2]:

- Impact (30%): "the real-world potential of the Project, who benefits, how much it matters, whether it could become something people use, and whether it fits one of the problem statements".
- **Use of Meta AI Tooling (25%)**: "how creatively the team used Meta's AI tooling, whether they went beyond a basic integration, and whether they surfaced unexpected capabilities".
- Technical Depth & Execution (20%): "whether the engineering is sound and thoughtfully refined and the Project demonstrates real craft".
- Demo (25%): "whether the Project has a working, impressive demo, whether the product holds up live, and the quality of the demo video".

**Track and prizes** [E1, E2]: the Indie track is "Judged on creativity, technical ambition, and whether it works", open to individuals and teams of up to four. Prizes are $150k, $100k, $75k, $50k and $25k. **Bonus prizes** total up to $50,000; categories "may include, without limitation, a community vote award, most viral project award, or other unique or notable project categories designated by the Organizers", announced on or about 10 November 2026.

**"Best Agentic Use-Case" is UNVERIFIED.** It does not appear on the public event page or in the Official Rules. It may be on the login-only Details page or in Discord. The same goes for the "Stage 1 pass/fail on use of Meta's models" rule in this project's notes. Check both in the logged-in Details page before submitting.

Key dates [E1]: submissions are due 4 Nov, 9:00 PM ET (5 Nov 02:00 UTC). Judging runs 4–8 Nov, and finals are on 9 Nov.

---

## 2. Meta Model API models Noren does not use yet

Model list and modalities [M1]:

| Id | In | Out | Notes |
|---|---|---|---|
| `muse-wonder-1.0` | text, image, video, audio, PDF | text | Preview. "built for complex software engineering and long-horizon agentic work" [M2]. 1,048,576-token context |
| `muse-spark-1.3` / `1.2` / `1.1` | text, image, video, audio, PDF | text | All versions take image input. For 1.3, "Audio support is not full" |
| `muse-image-1.0` | text, image | image | Generates and edits; endpoints `/v1/images/generations` and `/v1/images/edits` |
| `sam-3.1` | text prompt, image, video | boxes and masks | Responses API |
| Muse Glimmer, Muse Spark Open | — | — | Open weights, **not on the Model API** |

Prices (Standard mode) [M3]: Muse Spark $1.25 in / $4.25 out per M tokens; Muse Wonder $4.00 / $20.00; Muse Image $0.01 per generated image; Muse Voice Transcribe $0.18 per audio hour; **SAM 3.1 $2.50 per 1,000 images and $0.20 per 1,000 video frames (minimum 50 frames per video request)**. "Standard mode doesn't use your content for training." Contributor mode trades a discount for training on "your prompts, code, files, and context, plus the model responses". Rate limits are per team: SAM 3.1 has 3,000 RPM and Muse Image 150 RPM. The page mentions no free tier.

**`muse-image-1.0` cannot be used without generating content.** The image-generation guide describes generating, editing and multi-turn refinement only, with built-in web and image search (switchable with `enable_web_search`). It describes no captioning or understanding mode [M4]. Any use would break Noren's rule, so it is out. For reading an image, use Muse Spark's image input instead [M1].

**`muse-wonder-1.0`** is a larger reasoning model on the same endpoints. "Switching is a model ID change." Meta says Wonder suits "long-running, complex tasks" and Spark suits "high-volume, latency-sensitive, or cost-sensitive work" [M1]. Noren's jobs are short checks, so Wonder adds cost and, very likely, latency. Its latency is UNVERIFIED.

**`sam-3.1` on the API** [M5, M6]:

- Call `POST /v1/responses` with `model: "sam-3.1"`. Send an `input_text` that is "a short noun phrase that names one object", plus an `input_image`.
- `image_url` accepts "a public URL or a base64 data URL". A Files API `file_id` is documented for video only.
- Box and point prompts go inside `input_text` as tokens, for example `<|box;x1=..;y1=..;x2=..;y2=..;w=..;h=..|>` and `<|point;x=..;y=..;w=..;h=..|>`. A leading `-` makes a point negative.
- Masks stream back as text and decode to a binary raster with Meta's parser, `@meta-sam/parser` 0.0.13 or later. Set `metadata.include_confidence: "true"` to get a 0–1 score per match.
- Video takes MP4 or MOV, up to 15,000 frames, and tracks up to 16 objects.
- **Not documented:** image size limits, and whether non-English prompts work. Assume English noun phrases, for example "curtain" rather than "noren". This is UNVERIFIED.

**Realtime Muse Voice Transcribe** [M7]:

- `wss://api.meta.ai/v1/asr/realtime`. Send 16-bit mono PCM at 24 kHz (preferred) or 16 kHz.
- The default `CUMULATIVE` mode sends "the complete current hypothesis", so each partial replaces the last one.
- Sessions last up to 60 minutes. The model covers 25 languages including Japanese, with `languageBias`, `keywords` and optional `DIARIZATION`.
- It costs the same as batch. There are no word timestamps and no confidence scores.
- **How a browser authenticates (ephemeral token or not) is not documented.** The cookbook page was partly behind a sign-in [M8]. Plan for a server relay.

**Muse Spark audio input** [M9]: send audio as an `input_audio` part (wav or mp3, inline base64, or `audio_url` / `file_id` on the Responses API). "Audio understanding in Muse Spark 1.3 is currently not fully supported", and the examples use `muse-spark-1.2`. Set `max_tokens` to at least 4000, because reasoning shares the output budget. No size or length limit is stated.

---

## 3. Open-weight families (status on 2026-11-03)

Release dates are the model card's stated date where one exists; otherwise the Hugging Face repo creation date [H1], marked "(repo)".

**Muse Glimmer** [G1, G2, H2, V1]
- Repos: `meta-models/Muse-Glimmer-30B` (29.78B params), plus `-assistant` (the DFlash speculative-decoding drafter), `-GGUF` and `-ExecuTorch-PTE`. "Model Release Date: August 2026". **Apache-2.0**, not gated.
- Dense transformer with a ~1.8B Perception Encoder. Input is text and images, output is text. Context 131,072+. Knowledge cutoff 4 Jan 2026. Reasoning strength low, medium, high or xhigh.
- Languages: "trained on data from more than 100 languages", and "has not been evaluated on all languages". **No Japanese figure.** The card says "Audio input/output is not supported."
- Hardware: 64 GB VRAM at full precision, 32 GB (0.2% degradation) or 24 GB (1.0%) quantized. 233 tok/s on an RTX 5090 with speculation.
- Hosted: Hugging Face maps it to Together, Featherless and DeepInfra. The Vercel AI Gateway lists `meta/muse-glimmer-30b` through **Together AI** at **$0.35 in / $1.50 out per M tokens**, with tools, `response_format` and `structured_outputs` supported. Fireworks is named only as a "launch partner" [G2]; whether it serves Glimmer is UNVERIFIED.

**Muse Spark Open** [S1, H2, V1]
- `meta-models/Muse-Spark-Open-816B-A42B`, plus `-NVFP4`. Repo created 2026-09-15 (repo). 816B-parameter MoE with 42B active. Input is text, image, audio and video; output is text; 1,048,576 context.
- Licence: **Muse Model License** plus an Acceptable Use Policy. The terms were not read (the repo is gated), so they are UNVERIFIED.
- Self-hosting: BF16 needs about 1.65 TB of weights on 8 GPUs (example 8 × B300); NVFP4 needs about 537 GB on one 4-GPU Blackwell node.
- The Vercel Gateway lists `meta/muse-spark-open` on Baseten, Fireworks, Modal, Nebius and Together, all at $1.25 / $4.25, the same as the Meta API. Hugging Face maps it to Baseten.

**Llama** [H1, H2, L1]
- There is no Llama release after Llama 4 on the `meta-llama` org. The newest repos are dated April 2025.
- Llama 4 Scout (`Llama-4-Scout-17B-16E-Instruct`, 109B total) and Maverick (`Llama-4-Maverick-17B-128E-Instruct-FP8`, 402B total) both have 17B active parameters and the Llama 4 Community License.
- Listed languages: ar, de, en, es, fr, hi, id, it, pt, th, tl, vi. **Japanese is not listed.**
- Vercel Gateway lists `meta/llama-4-scout` and `meta/llama-4-maverick` [V1].

**Omnilingual ASR** [O1, O2, O3]
- Code and weights are Apache-2.0. Version 0.1.0 shipped 10 Nov 2025. The v2 checkpoints, with better CER and an "Unlimited" long-audio variant, came in December 2025. Weights download from `dl.fbaipublicfiles.com`; the Hugging Face repos have no inference provider.
- Sizes (VRAM, speed on an A100 with 30 s of BF16 audio):

  | Model | VRAM | Speed |
  |---|---|---|
  | `omniASR_CTC_300M_v2` | ~2 GiB | 96x real time |
  | `omniASR_CTC_1B_v2` | ~3 GiB | — |
  | `omniASR_CTC_3B_v2` | ~8 GiB | — |
  | `omniASR_CTC_7B_v2` | ~15 GiB | 16x |
  | `omniASR_LLM_7B_v2` | ~17 GiB | ~1x |
  | `omniASR_LLM_Unlimited_7B_v2` | ~17 GiB | — |
  | `omniASR_LLM_7B_ZS` | ~20 GiB | — |

- "Currently only audio files shorter than 40 seconds are accepted" for CTC and LLM models. The Unlimited variants lift this. No streaming.
- **Japanese:** the per-language CSV (7B LLM-ASR, the v1 file name) gives `jpn_Jpan` **CER 19.2** from 934.8 training hours. Comparisons from the same file: `kor_Hang` 5.8, `cmn_Hans` 11.5, `yue_Hant` 17.0, `eng_Latn` 3.0. 76.6% of the 1,683 rows are under CER 10. The evaluation set behind the CSV is not named.
- Japanese CER also counts script choices (祖母 against そぼ) as errors, the same kind of error Muse made (see project notes). Even so, 19.2 is too weak to arbitrate Muse's output.

**Seamless and MMS** [H2, SM1]
- `facebook/seamless-m4t-v2-large`: 2.3B parameters. Does speech-to-speech and speech-to-text translation, text-to-text translation and ASR, with Japanese supported for speech and text in both directions. **CC-BY-NC-4.0**. Repo from Nov 2023. No Japanese metric is published.
- `facebook/seamless-streaming`: CC-BY-NC-4.0.
- `facebook/mms-1b-all`: CC-BY-NC-4.0, May 2023.
- Non-commercial licences are a poor fit for an open-source product that might be piloted with businesses.

**SAM 3 / 3.1** [SA1, H2]
- `facebook/sam3` (repo Nov 2025; 848M params; detector and tracker share one vision encoder). `facebook/sam3.1` "released on 03/27/2026", adding "shared-memory ... joint multi-object tracking that is significantly faster without sacrificing accuracy".
- **SAM License** (custom). Gated, with a form asking for name, date of birth and affiliation.
- Prompts: text concepts, points, boxes, masks and exemplars.
- Self-hosting needs Python 3.12+, PyTorch 2.7+ and CUDA 12.6+. **No VRAM figure is published** (UNVERIFIED). No Hugging Face inference provider. The Meta API is the easy path.

**Safety classifiers** [PG1, LG1, H2]
- **Llama Prompt Guard 2 86M** (mDeBERTa-base) and **22M** (DeBERTa-xsmall), April 2025, Llama 4 Community License.
  - Labels are binary "benign" or "malicious", where malicious means "explicitly tries to override prior instructions". There is no separate injection label.
  - It reads a 512-token window; split longer text and scan the parts in parallel. Latency is 92.4 ms (86M) or 19.3 ms (22M) on an A100.
  - Evaluated languages: en, fr, de, hi, it, pt, es, th. **Japanese is not listed.**
  - The 86M model is served by Hugging Face's own `hf-inference` provider.
- **Llama Guard 4 12B** (April 2025, Llama 4 licence): text and images in, safe/unsafe out with S1–S14 categories. Runs on "a single GPU". Japanese is not listed. Hugging Face maps it to DeepInfra.

**Vision and other 2025–2026 releases** [H1, H2]
- DINOv3 (Aug 2025, DINOv3 License, gated). PE-Core (Apr 2025, Apache-2.0). Perception-LM 1B/3B/8B (FAIR non-commercial). V-JEPA 2 (MIT).
- 2026: Sapiens2 (Apr 2026, human pose and segmentation, custom licence), MobileMoE (Jun 2026, FAIR non-commercial), MoEViE (Aug 2026, CC-BY-NC), and `facebook/meta-encoder` (Sep 2026, Apache-2.0, a 30B multimodal embedding fine-tuned from Glimmer, tagged similarity and image-text retrieval).
- None does a job Noren needs before 5 Nov.
- ai.meta.com/blog listed only five 2026 posts on the page we fetched, including "Introducing Muse Spark 1.1" (9 Jul) and "Introducing Muse Image and Muse Video" (7 Jul) [B1]. Glimmer and Spark Open release posts were not found there; the dev.meta.ai pages cover them.

---

## 4. GPU needs and who already serves what

| Model | Self-host need | Already served by (primary evidence) |
|---|---|---|
| Omnilingual CTC 300M v2 / LLM 7B v2 | ~2 GiB / ~17 GiB VRAM | None found. HF provider map empty [H2]; Fireworks, Baseten and Modal UNVERIFIED (other note) |
| SAM 3.1 | CUDA 12.6+; VRAM unpublished | **Meta Model API `sam-3.1`** [M3]; no HF provider |
| Prompt Guard 2 86M | 279M params incl. embeddings (HF safetensors total); CPU may suffice (UNVERIFIED) | HF Inference `hf-inference` [H2] |
| Llama Guard 4 12B | one GPU; 12.0B params, BF16 | DeepInfra via HF [H2] |
| Muse Glimmer 30B | 24–64 GB VRAM | Together (Vercel Gateway and HF), Featherless, DeepInfra (HF) [V1, H2] |
| Muse Spark Open | 4–8 Blackwell-class GPUs | Baseten, Fireworks, Modal, Nebius, Together (Vercel Gateway) [V1] |

Noren already supports a `gateway` provider ("vendor/model" ids through the Vercel AI Gateway) next to `meta` (`src/lib/ai/config.ts`). So a Glimmer or Spark Open step can be a settings change, provided an `AI_GATEWAY_API_KEY` is set. Whether it is set on Convex prod today is UNVERIFIED.

---

## 5. Ranked shortlist for Noren (by value for the 5 Nov submission)

Ground rules for every item:
- AI only transcribes, translates or checks people's own words.
- A person approves anything that is shown publicly.
- Any **new processor** (Together, Hugging Face, a GPU host) is named in the owner consent text before real owner words touch it. Until then, use only the labelled mock owner.

**1. Muse Glimmer for translation, a round-trip check and a faster follow-up agent.**
- Model: `meta/muse-glimmer-30b` through the Vercel AI Gateway, which routes to Together.
- What it does: set `AI_MODEL_TRANSLATE` and/or `AI_MODEL_FOLLOWUP` to the Glimmer id. Then add a **round-trip check**: Glimmer translates the approved English back to Japanese, and the pair is shown to the human checker when the meaning drifts. The labels "machine translation" and "unchecked" stay as they are.
- Effort: 2–4 h, including the consent-text line and a live check.
- Demo value: two Meta models with clear roles (Spark extracts, Glimmer translates, checks and suggests). The agent should drop from 38–81 s to a speed usable mid-interview, but that speed is unmeasured (UNVERIFIED). Glimmer is named in the Official Rules, and its card stresses agentic tool use [G1], which fits the possible agentic bonus.
- Risk: Japanese quality UNVERIFIED (run the existing live-check script on the mock interview first). Together becomes a new processor. Keep the per-step switch so Spark can come back with one setting.

**2. SAM 3.1 cuts the noren out of the owner's own storefront photo, plus a privacy check.**
- Model: `sam-3.1` on the Meta Model API, called from a Convex action with a base64 data URL.
- What it does: the owner uploads a photo and taps the curtain. A text prompt ("curtain") or a point or box token gives the mask. The cut-out becomes the map pin only after the owner approves it, the same way they approve a statement. A second call with "person" and "license plate" flags people and plates, so the owner can blur them or choose another photo before anything is published.
- Effort: 8–12 h. Noren has **no owner photo upload today** (a grep of `src/` and `convex/` finds only aerial map photos), so this needs storage, a consent line for photos, the parser and a MapLibre `addImage` pin.
- Demo value: very high. It is visual, uses an API model the event page names, and is the kind of "unexpected capability" the 25% criterion rewards. No pixel is generated; the pin is the owner's own photo.
- Risk: the timeline. Also, an English concept prompt may miss a noren (fall back to the owner's tap). Image size limits are unpublished. Cost is negligible ($0.0025 per image).

**3. Flag repeated fragments, with Muse Spark 1.2 re-listening.**
- Model: deterministic code, plus `muse-spark-1.2` with `input_audio` on the Meta API.
- What it does: code finds immediate repeats in the Muse Voice Transcribe output (今も今も). For each one, a clip of 40 s or less is sent to Spark 1.2, which answers "repeated in the audio: yes / no / unsure". The interviewer hears the clip and decides. The text is **never** auto-edited.
- Effort: 3–5 h.
- Demo value: medium. It shows honest handling of a known model flaw and keeps a person in charge of the owner's words. No new processor, no consent change.
- Risk: Spark's audio judgement is unmeasured, and the docs warn 1.3 audio is degraded [M9]. If it proves unreliable, ship the detector and the play-clip button alone.

**4. Quote-backed map layers.**
- Model: `muse-spark-1.3` (already in use).
- What it does: a steward writes a fixed list of layers, for example "rebuilt after 1945", "three generations", "made by hand". Spark returns only **ids of approved statements** that fit each layer, and code rejects any id that does not exist. A steward approves membership. Every pin in a layer opens the exact quote.
- Effort: 4–6 h.
- Demo value: high. The map becomes a way to explore people's own words, which fits "Build for Your World" and Nagasaki's history.
- Risk: the rule line. The AI must never write the layer names or any text; it only sorts existing quotes, and a person signs off. A wrong match is visible because the quote is right there.

**5. Live Japanese captions with realtime Muse Voice Transcribe (instead of Seamless).**
- Model: `muse-voice-transcribe-1.0` over `wss://api.meta.ai/v1/asr/realtime`.
- What it does: the interviewer sees the owner's words appear live, on the same provider and model the consent already names. Seamless is CC-BY-NC, needs a GPU and adds a processor; it loses on every count.
- Effort: 6–10 h, because the key cannot reach the browser and no client token is documented. That means a small relay, which neither Convex nor a Vercel function hosts well.
- Demo value: high on video.
- Risk: high for the deadline. Treat it as a stretch goal or post-hackathon work. Live text is a working aid only; the batch transcript stays the record.

**6. Prompt Guard 2 screening of transcripts before the follow-up agent (optional).**
- Model: `meta-llama/Llama-Prompt-Guard-2-86M` via HF Inference.
- What it does: split the transcript into 512-token windows, classify each, and show "this passage reads like an instruction to the AI; it was treated as quoted speech" to managers.
- Effort: 2–4 h.
- Demo value: low to medium. It makes "transcripts are data, not instructions" visible.
- Risk: Japanese is outside its evaluated languages, so expect false positives (untested). It adds Hugging Face as a processor. The real defence is already structural: transcripts sit in a data slot, and the agent's only tool (`submit_questions`) stores nothing. Do this only if 1–3 are done.

**Rejected candidates:**
- **Omnilingual ASR as a second transcriber.** Japanese CER 19.2 is weaker than the transcriber it would check. It needs a GPU deployment and 40 s chunking, and adds a processor. Item 3 gets the same benefit on the existing provider.
- **Llama Guard 4.** Wrong risk model and no Japanese.
- **Muse Image.** Generation only.
- **Muse Wonder.** Cost with no matching job.
- **Llama 4.** No Japanese in its official list, and older than Glimmer.

---

## Sources

- [E1] Cerebral Valley, Meta Global AI Developer Hackathon event page: https://cerebralvalley.ai/e/meta-ai-developer-hackathon (Details tab https://cerebralvalley.ai/e/meta-ai-developer-hackathon/details requires login, not read)
- [E2] Official Rules and Event Waiver: https://cerebralvalley.ai/e/meta-ai-developer-hackathon/waiver
- [M1] Meta Model API, Models: https://dev.meta.ai/docs/models
- [M2] Meta Model API docs home: https://dev.meta.ai/docs
- [M3] Pricing and rate limits: https://dev.meta.ai/docs/pricing-rate-limits
- [M4] Image generation: https://dev.meta.ai/docs/image-generation
- [M5] Media segmentation and SAM overview: https://dev.meta.ai/docs/media-segmentation, https://dev.meta.ai/docs/sam/overview
- [M6] SAM segmenting guide: https://dev.meta.ai/docs/sam/segmenting
- [M7] Speech to text: https://dev.meta.ai/docs/speech-to-text
- [M8] Muse Voice Transcribe cookbook (partly behind sign-in): https://dev.meta.ai/docs/cookbook/muse-voice-transcribe
- [M9] Video and audio understanding: https://dev.meta.ai/docs/video-understanding
- [G1] Muse Glimmer model card: https://huggingface.co/meta-models/Muse-Glimmer-30B (raw README read)
- [G2] Muse Glimmer on dev.meta.ai: https://dev.meta.ai/docs/muse-glimmer
- [S1] Muse Spark Open: https://dev.meta.ai/docs/muse-spark-open; licence https://huggingface.co/meta-models/Muse-Spark-Open-816B-A42B/blob/main/LICENSE.md (gated, not read)
- [H1] Hugging Face model API listings: https://huggingface.co/api/models?author=meta-models, https://huggingface.co/api/models?author=meta-llama, https://huggingface.co/api/models?author=facebook (sorted by createdAt)
- [H2] Hugging Face per-model API (licence, gating, params, `inferenceProviderMapping`), e.g. https://huggingface.co/api/models/meta-models/Muse-Glimmer-30B?expand[]=inferenceProviderMapping, and the same for each repo id named above
- [L1] Llama 4 Scout card metadata: https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct
- [O1] Omnilingual ASR repo and README: https://github.com/facebookresearch/omnilingual-asr
- [O2] Per-language CER file: https://github.com/facebookresearch/omnilingual-asr/blob/main/per_language_results_table_7B_llm_asr.csv; changelog https://github.com/facebookresearch/omnilingual-asr/blob/main/CHANGELOG.md
- [O3] Omnilingual ASR model card: https://huggingface.co/facebook/omniASR-LLM-7B
- [SM1] SeamlessM4T v2 card: https://huggingface.co/facebook/seamless-m4t-v2-large
- [SA1] SAM 3 / 3.1 repo: https://github.com/facebookresearch/sam3; weights https://huggingface.co/facebook/sam3.1 (gated)
- [PG1] Llama Prompt Guard 2 card: https://huggingface.co/meta-llama/Llama-Prompt-Guard-2-86M
- [LG1] Llama Guard 4 card: https://huggingface.co/meta-llama/Llama-Guard-4-12B
- [V1] Vercel AI Gateway public model API: https://ai-gateway.vercel.sh/v1/models and https://ai-gateway.vercel.sh/v1/models/meta/muse-glimmer-30b/endpoints, https://ai-gateway.vercel.sh/v1/models/meta/muse-spark-open/endpoints
- [B1] Meta AI blog index: https://ai.meta.com/blog/
