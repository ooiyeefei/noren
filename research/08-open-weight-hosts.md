# 08. Open-weight hosts: Fireworks AI, Baseten, Modal

Lane: what Noren can run today on the three hosts where the user has credits. Covers open-weight LLMs (Meta first, then the strongest models for Japanese), speech-to-text, tool calling and structured output, speed, prices, data handling and regions, embeddings and rerank, and a short look at fine-tuning. The ranked list of uses is at the end. Meta's model families in general are covered by another agent, so this report covers only which Meta models these three hosts serve. Batch speech-to-text, embeddings for place matching and APPI basics are in `05-ai-layer.md`. Streaming speech-to-text and kotoba-whisper are in `07-live-transcription-translation.md`. Neither is repeated here.

All facts were accessed on **2026-11-03** (today). Hosted-model catalogues on these platforms change monthly. Re-check before you spend money or change the consent text.

## Method and caveats

- **Sources.** Primary sources only: the vendors' docs, fetched as raw Markdown through each docs site's `llms.txt` index; pricing pages; model-library pages; terms of service (the Fireworks terms PDF was converted with `pdftotext`); and Hugging Face model cards and API. Web search was used only to find pages.
- **How pages were read.** Some pages (pricing, model-library pages, the Baseten and Modal terms) were read through a summarising fetch tool. Wherever a quote below came through that tool, it says so. Re-read those lines on the live page before pasting them into owner consent text.
- **No accounts, no paid calls.** Nothing was signed up for and no paid or authenticated API was called. Baseten's `/v1/models` endpoint returned 401 without a key, so its exact model list comes from the pricing page, the library page and the slug table in the docs. The only User-Agent sent was `Noren/0.1 (+https://noren.yooi.me)`, and no email address went into any request.
- **Two gaps that matter.** (1) **No Japanese benchmark was found on any host page** for any of these LLMs, so Japanese quality is **UNVERIFIED** throughout and needs a small test on Noren's own consented fixtures. (2) **No host publishes a throughput or latency figure for a specific model** except Fireworks' targets for its Fast tier. The speed numbers below are vendor targets or model-card figures, and they are labelled that way.
- **No Llama on serverless.** No Meta *Llama* model is available pay-per-token on any of the three hosts. The Meta open-weight models they do serve are **Muse Spark Open** (all three hosts, per token) and **Muse Glimmer 30B** (dedicated GPUs only).
- This is not legal advice. Statements about regions and terms are technical readings of the vendors' documents.

---

## Summary table

| # | Option | What it does for us | Verdict | One line why |
|---|---|---|---|---|
| 1 | Fireworks `deepseek-v4p1-flash-1017` or `glm-5p3-flash` as an independent `entail` checker | Second model family checks that each translation says only what the owner said | **MVP (try first)** | Serverless, $0.15–0.30 per 1M input tokens, JSON schema enforced while the model generates, ZDR and no training in the terms (§3.6); not a Meta model, so no Meta points |
| 2 | Same models on Baseten (`deepseek-ai/DeepSeek-V4.1-Flash-1017`, `zai-org/GLM-5.3-Flash`) | Same as 1 | **MVP-equal** | Same weights and similar prices; pick whichever host has more credit. `reasoning_effort: none` is documented |
| 3 | Muse Glimmer 30B (Meta, Apache-2.0) on a Modal or Fireworks dedicated GPU | Faster Meta model for the live follow-up agent | **try if time** | The only Meta model on these hosts with tool use and a reasoning-strength setting; dedicated-only, so costs about $2.50–8 per GPU-hour plus cold start |
| 4 | Fireworks `fireworks/qwen3-embedding-8b` (plus `qwen3-reranker-8b`) | Group approved quotes into map layers; search across Japanese and English | **later (cheap demo add-on)** | $0.10 per 1M tokens, serverless; a demo costs under one cent; layer names must stay human-chosen |
| 5 | Whisper large-v3 or kotoba-whisper on Modal (A10 or L4) | Second transcriber that flags where it disagrees with Muse Voice | **later** | Free $30/month of plan credit covers it, and owner audio can avoid payload storage; adds work, and on its own does not fix Muse Voice's repeats |
| 6 | Muse Spark Open with audio input (Baseten, Modal Shared) | Meta model checks each quote against the audio clip | **experiment** | Meta model with audio input, but reasoning is always on and the token cost per second of audio is UNVERIFIED |
| 7 | Muse Spark Open, text only (all three hosts) | Fallback if Meta's own API goes down | **fallback only** | $1.25 / $4.25 per 1M tokens; reasoning always on (Baseten); no structured output on Baseten; no evidence it is faster than Muse Spark 1.3 |
| 8 | Llama Prompt Guard 2 86M (Meta) on Modal | Screens transcripts for prompt injection before they reach the agent | **later** | Small and fast (92 ms on an A100); **Japanese not in its eval set**; the structural defences already matter more |
| 9 | Llama 3.3 70B / Llama 4 Maverick (Fireworks dedicated), Llama Truss examples (Baseten) | "Fast Llama" for the agent | **avoid** | Dedicated-only, older than Muse Glimmer, and Japanese strength unverified |
| 10 | Fireworks Whisper / streaming ASR | Hosted Whisper | **avoid** | The ASR docs and Whisper model pages now return 404 or "Model not found" |
| 11 | Baseten Whisper large-v3 / turbo, Qwen3-ASR 1.7B (dedicated) | Hosted open-weight ASR with WebSocket streaming | **later** | Japanese is listed for Qwen3-ASR; the GPU (RTX PRO 6000) price was not on the pricing page |
| 12 | Fine-tuning (Fireworks managed SFT, Baseten Loops, Modal) | Tune a model on Noren's data | **avoid** | Owner consent does not cover training on owners' words; there is no time before the deadline |
| 13 | Fireworks Responses API; Modal Web Functions for audio | (traps) | **avoid** | Responses API stores data for up to 30 days by default; Modal Function inputs and outputs are kept for up to 7 days |

---

## 1. Fireworks AI

**Base URL (OpenAI-compatible):** `https://api.fireworks.ai/inference/v1`. Chat Completions, Embeddings and `/rerank` are documented. The US-only variant is `https://us.api.fireworks.ai/inference/v1`. [S1][S2][S7]

### 1.1 Models available now
Serverless prices are per 1M tokens, given as input / cached input / output, Standard tier. IDs were read from the pricing page's URL slugs and checked against model pages where marked ✓. [S3][S4]

| Model | ID | Price | Notes |
|---|---|---|---|
| **Muse Spark Open** (Meta) ✓ | `accounts/fireworks/models/muse-spark-open` | $1.25 / $0.15 / $4.25 | Model page: 816B total, 42B active, 1M context, reasoning model, function calling yes, image input. Structured output not stated. Served US-only [S5][S7] |
| DeepSeek V4.1 Flash 1017 ✓ | `accounts/fireworks/models/deepseek-v4p1-flash-1017` | $0.30 / $0.006 / $1.20 | 1M context, function calling [S6]; Fireworks' top pick for "fast extraction" and "agents" [S8] |
| GLM 5.3 Flash ✓ | `accounts/fireworks/models/glm-5p3-flash` | $0.15 / $0.03 / $0.50 | Image and video input [S9] |
| gpt-oss-120b | `accounts/fireworks/models/gpt-oss-120b` | $0.15 / $0.015 / $0.60 | "General reasoning (medium)" [S8] |
| Kimi K3 | `accounts/fireworks/models/kimi-k3`; Fast: `accounts/fireworks/routers/kimi-k3-fast` | $3.00 / $0.30 / $15.00; Fast $4.50 / $0.45 / $22.50 | Top "agents with tool use" pick [S8] |
| GLM 5.3 | `accounts/fireworks/models/glm-5p3`; Fast: `accounts/fireworks/routers/glm-5p3-fast` | $1.40 / $0.26 / $4.40; Fast $2.10 / $0.39 / $6.60 | |
| Qwen 3.8 Max | `accounts/fireworks/models/qwen3p8-max` | $2.00 / $0.25 / $6.00 | |
| MiniMax M3 | `accounts/fireworks/models/minimax-m3` | $0.30 / $0.06 / $1.20 | |
| Nemotron 3.5 Lightning 30B A3B | `accounts/fireworks/models/nemotron-lightning-3p5-30b-a3b` | $0.05 / $0.01 / $0.20 | Cheapest LLM listed |

**Dedicated only (no serverless):** `accounts/fireworks/models/muse-glimmer-30b` (Meta, 131k context, function calling, LoRA training) [S10]; `llama-v3p3-70b-instruct` [S11]; `llama4-maverick-instruct-basic` [S12]; Qwen3 Omni 30B A3B (the only model with audio input, dedicated) [S9].

Batch API: 50% of the serverless price [S4]. Serverless models give at least 2 weeks' notice before removal [S13].

### 1.2 Speech-to-text
**None available today, as far as the docs show.** The current docs index has no ASR page [S1]. The old guide `docs.fireworks.ai/guides/querying-asr-models` returns 404, and `app.fireworks.ai/models/fireworks/whisper-v3`, `whisper-v3-turbo` and `fireworks-asr-large` all show "Model not found" (checked today). Whether the old `audio-prod` endpoint still answers is **UNVERIFIED**. Do not plan on it. The only audio path left is Qwen3 Omni on a dedicated deployment [S9].

### 1.3 Tool calling and structured output
- Tool calling uses the OpenAI `tools` / `tool_choice` format. Parallel calls work on some models only [S14].
- `response_format` accepts `json_object` or `json_schema`. The schema is "enforced during generation" (constrained decoding), and a BNF grammar mode is also available [S15]. Tool `parameters` support the same JSON Schema features [S14].
- Whether Muse Spark Open honours `json_schema` on Fireworks is not stated: **UNVERIFIED**.

### 1.4 Speed (vendor-claimed)
- The Fast tier "aim[s] for **100+ tokens per second**" (Kimi K3 Fast, GLM 5.3 Fast). Ultrafast aims for **1500+ tokens per second** and is a private preview (`deepseek-v4p1-flash-ultrafast`) [S16].
- No per-model figure was found, and Muse Spark Open has no Fast variant [S16].
- Rate limits adapt to usage, counted in tokens per minute per model [S17].

### 1.5 Data handling and region
- **ZDR by default:** "Fireworks does not log or store prompt or generation data for any open models, without explicit user opt-in… prompt and generation data exist only in volatile memory for the duration of the request" [S18].
- **Exception:** the Responses API stores conversations "for up to 30 days" when `store=True`, which is the default [S18]. Use Chat Completions, or send `store=false`.
- **Terms of Service, §3.6 (Last Updated July 10, 2026), quoted from the PDF text:** "We will not use your Content to train our own models or to improve the Service. We will not retain any Content for longer than is necessary to provide the Service to you." Under the same section Fireworks may still "use safety screening tools on the Content", and ZDR "does not apply to… the Response API and any training, fine-tuning, or agent features" [S19].
- **Certifications:** SOC 2 Type II, ISO 27001, 27701 and 42001 [S20].
- **Region:** serverless runs multi-region. A US-only router exists for Kimi K3, DeepSeek V4.1 Flash (and 1017), GLM 5.3 (and Flash) and Muse Spark Open [S7]. **Dedicated deployments can pin to `AP_TOKYO_1` (H100) or `AP_TOKYO_2` (H200)**, but single-region quota starts at zero and must be requested [S21], and region-restricted deployments cost 1.5x [S22]. There is no Japan option for serverless.

### 1.6 Embeddings and rerank
`POST /inference/v1/embeddings` with `fireworks/qwen3-embedding-8b`: serverless, 40k context, resizable (`dimensions`), **$0.10 per 1M tokens**. Rerank uses `POST /inference/v1/rerank` with `fireworks/qwen3-reranker-8b`: serverless, **$0.20 per 1M tokens**. The Voyage 4 models and the smaller Qwen3 sizes are dedicated-only [S23]. Small BERT-style models cost $0.008–0.016 per 1M [S4]. The Qwen3-Embedding card claims "over 100 languages" and #1 on multilingual MTEB as of 5 June 2025 (vendor benchmark); the licence is Apache-2.0 [S24].

### 1.7 Dedicated GPUs and fine-tuning
- **GPU prices:** H100 $8.00/h, H200 $8.00/h, B200 $13.00/h [S22].
- **Managed LoRA SFT:** $0.50 per 1M training tokens for models up to 16B, $3.00 for 16–80B [S22].
- **Muse Glimmer 30B SFT is free until 2026-11-30** [S22][S25]. It is still not usable for Noren: see 12.

---

## 2. Baseten

**Base URL (OpenAI-compatible, Chat Completions and Responses):** `https://inference.baseten.co/v1`. An Anthropic Messages beta is at `https://inference.baseten.co` [S26].

### 2.1 Model APIs (serverless, per token)
Slugs come from the reasoning-controls table [S27]. Prices are per 1M tokens (input / cached / output) from the pricing page [S28].

| Model | Slug | Price | Reasoning control |
|---|---|---|---|
| **Muse Spark Open** (Meta) | `meta-models/muse-spark-open` | $1.25 / $0.15 / $4.25 | **Always on, no control** |
| DeepSeek V4.1 Flash 1017 | `deepseek-ai/DeepSeek-V4.1-Flash-1017` | $0.30 / $0.007 / $1.20 | `reasoning_effort` none/low/medium/high/max |
| (Fast variant) | `deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast` | $0.60 / $0.014 / $2.40 | same |
| DeepSeek V4 Flash 0731 | `deepseek-ai/DeepSeek-V4-Flash-0731` | $0.13 / $0.028 / $0.26 | `reasoning_effort` |
| GLM 5.3 Flash | `zai-org/GLM-5.3-Flash` | $0.15 / $0.03 / $0.50 | `reasoning_effort` |
| GLM 5.3 | `zai-org/GLM-5.3` | $1.40 / $0.14 / $4.40 | `reasoning_effort` |
| Kimi K3 | `moonshotai/Kimi-K3` | $3.00 / $0.30 / $15.00 | `reasoning_effort` |
| gpt-oss-120b | `openai/gpt-oss-120b` | $0.10 / — / $0.50 | `reasoning_effort` |

- **No Llama or Qwen Model API** appears on the pricing page or the library page [S28][S29].
- **Llama runs only on dedicated deployments**, from Truss examples (Llama 3.1, 3.2, 3.3 and 4) [S30].
- **Deprecation notice:** 30 days, and none are scheduled now [S31].

### 2.2 Tool calling and structured output
- **Tool calling:** every language model in the table supports it, with `strict: true` and `tool_choice` shown [S26][S32].
- **Structured output:** every model supports it **except Muse Spark Open**, which also ignores `logprobs` and rejects `n>1` [S26][S33].
- **Muse Spark Open audio input:** it takes audio through `audio_url`. Formats are WAV, MP3, FLAC, OGG and M4A at 8–48 kHz, up to 4 files per request, 25 MB and 5 minutes each. Audio "is converted to input tokens" at the model's input rate [S34]. Tokens per second of audio: **UNVERIFIED**.

### 2.3 Speech-to-text (dedicated GPUs only)
- **Library models:** Whisper Large V3 (`whisper`), Whisper Large V3 Turbo, Qwen3-ASR 1.7B, Voxtral Mini 4B Realtime, MOSS Transcribe Diarize and Nemotron 3 Diarization. None of them is a Model API [S29].
- **Whisper page:** claims a "1800x real-time factor (1 hour of audio transcribed in 2 seconds)" on an RTX-PRO-6000 (vendor claim) and offers batch and WebSocket real-time deployments. Japanese, word timestamps and a per-minute price are not stated [S35].
- **Qwen3-ASR:** Apache-2.0 and lists **Japanese (ja)** among 30 languages. Its companion Qwen3-ForcedAligner-0.6B gives timestamps for Japanese [S36].
- **Baseten's own test** (2026-09-18, one RTX Pro 6000, Qwen3-ASR, 11 s English clip): median commit-to-flush of 145–174 ms at 1–4 sessions. Baseten says this "doesn't establish production capacity" [S37].
- RTX PRO 6000 hourly price: **UNVERIFIED**, because it is not on the pricing page that was read.

### 2.4 Speed
No per-model token-throughput figures are published. Fast variants use "dedicated capacity for higher sustained throughput" [S26].

### 2.5 Data handling and region
- **ZDR:** "For synchronous Model API requests, Baseten doesn't store inputs or outputs under its zero data retention policy" [S26]. **Async inference** keeps inputs queued for up to 72 h [S38].
- **Terms and Conditions §6.3 (last updated 2026-09-15; read through the fetch tool):** "Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, … to train, fine-tune, or otherwise develop machine learning or artificial intelligence models" [S39].
- **DPA §4.4:** the same no-training clause for personal data [S40]. SOC 2 Type II and HIPAA [S38].
- **Region:** "Model APIs use a shared endpoint, and the regions serving a model can change", and region limits come only from a compliance policy that support sets [S26]. **Regional deployments offer only `us` and `eu`**, with no Japan [S41].

### 2.6 GPUs, embeddings, credits
- **GPU prices** (per-minute rates × 60): T4 $0.63/h, L4 $0.85/h, A10G $1.21/h, A100 $4.00/h, H100 $6.50/h, B200 $9.98/h [S28].
- **Embeddings:** Qwen3 8B Embedding and Reranker, EmbeddingGemma and others, all on dedicated BEI [S29].
- **New-account credit:** "new Baseten accounts come with credits", with no amount given [S28].

---

## 3. Modal

Modal mainly rents GPUs that run your own container. It now also offers managed **Endpoints** with OpenAI-compatible Chat Completions, Responses, Embeddings and `/v1/models`. Each endpoint has its own `<your-endpoint-url>/v1` and needs a proxy token [S42].

### 3.1 Models available now
- **Shared Endpoints (per token, Modal-managed)** [S43]:
  - **Muse Spark Open**: text, image and **audio**, $1.25 / $0.15 / $4.25. The model id in requests is `meta-models/Muse-Spark-Open-816B-A42B`, and the licence is the "Muse Model License" [S44].
  - DeepSeek V4.1 Flash 1017: $0.25 / $0.005 / $1.00.
  - GLM 5.3 Flash NVFP4: $0.15 / $0.03 / $0.50.
  - Others: GLM 5.3, Qwen3.8-Max, Kimi K3.
  - **"Credits included with your plan cannot be used for Shared Endpoint usage"**, and Shared Endpoints route through `us-west` on a global compute pool [S45][S46].
- **Dedicated Endpoints (billed per second of GPU time)** [S43]:
  - **Muse Glimmer 30B** BF16 or NVFP4 (`meta-models/Muse-Glimmer-30B`, Apache-2.0, 128k, function calling) [S47].
  - Also gpt-oss-120b, Qwen3.5/3.6/3.8, Gemma 4, Kimi K3, DeepSeek V4, and Qwen3 Embedding 0.6B and 8B.
  - **Llama is not in the Endpoint list.** It would mean your own vLLM deployment, following the example [S48].
- **Ready examples:**
  - Batched Whisper large-v3 on an A10G with dynamic batching, max batch 64. Its language is set to English, so change it to `<|ja|>` [S49].
  - Kyutai streaming STT (English/French model) [S50].
  - DeepSeek-V4-Flash, SGLang low-latency serving and TEI embeddings [S48].
- vLLM's OpenAI-compatible server also exposes `/v1/audio/transcriptions` for ASR models [S51]. That means a Modal Whisper server could plug into Noren's existing `TRANSCRIBE_BASE_URL` (`src/lib/ai/config.ts`). Parameter support (language, timestamps): **UNVERIFIED**.

### 3.2 Prices and free credit [S52]
- **GPU prices** (per-second rate × 3600): T4 $0.59/h, **L4 $0.80/h**, **A10 $1.10/h**, L40S $1.95/h, A100 40GB $2.10/h, **A100 80GB $2.50/h**, **H100 $3.95/h**, H200 $4.54/h, B200 $6.25/h.
- **Monthly credit:** **Starter $30/month** (no base fee). Team $100/month ($250 base).
- **Multipliers:** pinning a region costs 1.15x (broad) or 1.75x (narrow); non-preemptible costs 3x.
- **Dedicated Endpoints:** "An Endpoint scaled to zero does not incur compute charges" [S53].

### 3.3 Data handling and region
- **Terms §5.5(4) (Effective May 2026; read through the fetch tool):** "Modal will not, except with Customer's prior written consent: (i) train any AI model using Customer Data." §5.5(1) adds: "Input and Output shall be considered Customer Data" [S54].
- **Retention depends on the product** [S46]:
  - Function inputs and outputs, **including Web Functions**: "Up to 7 days, then deleted".
  - **Server and Auto Endpoint payloads: "Not stored — proxied directly to your container".**
  - Dedicated and Shared Endpoints: "zero data retention".
  - Logs: 1 day on Starter.
  - So owner audio should go through a Server or Endpoint, not a `@modal` web function.
- **Region:**
  - Container regions include **`jp` (Japan)** and `ap-northeast` [S55].
  - The doc groups `jp` with the 1.75x narrow tier only by table layout: **UNVERIFIED**.
  - No routing region is in Japan. Function payloads over 2 MiB and all storage products sit in the US [S56].

### 3.4 Fine-tuning
There is an example for fine-tuning Whisper on new words [S48]. See 12 for why fine-tuning is out of scope.

---

## 4. Cross-host notes

- **Meta models on these hosts:**
  - **Muse Spark Open** (816B/42B MoE, 1M context, open weights under the Muse Model License, gated on Hugging Face [S5][S44][S57]) is served per token on all three at the same price.
  - **Muse Glimmer 30B** (Apache-2.0, 29.6B dense, 131k context, tool use, reasoning strength `low` to `xhigh` set in the system prompt, "more than 100 languages", "Audio input/output is not supported") is dedicated-only [S25].
  - **Llama:** dedicated only, or self-run.
- **Japanese:** none of these LLMs has a Japanese score on a host page. Glimmer's card warns that performance "may degrade on languages outside the strongly supported set" without naming that set [S25]. **UNVERIFIED for every model**: test on Noren's fixtures before switching any step.
- **Who sees the data:** with all three hosts, DeepSeek, Zhipu, Moonshot and Meta weights run on the host's own infrastructure. Under the terms read, requests are not sent to the model's lab. The consent text should name the host (Fireworks, Baseten or Modal), not the lab.

---

## 5. What Noren could use them for (ranked)

Cost assumptions are estimates and are marked as such.

**1. An independent translation checker (`entail`) on a different model family.** Fireworks `accounts/fireworks/models/deepseek-v4p1-flash-1017`, or Baseten `deepseek-ai/DeepSeek-V4.1-Flash-1017` with `reasoning_effort: "low"`. Cheaper option: `glm-5p3-flash` / `zai-org/GLM-5.3-Flash`.
- **How:** use a strict `json_schema` such as `{supported: bool, unsupported_spans: [...]}`, sending the approved Japanese quote and the machine translation.
- **Cost (estimate):** about 2k input and 1.5k output tokens per check comes to about $0.002 on DeepSeek, or under $0.001 on GLM Flash. 200 checks cost about $0.50.
- **Why it beats Muse alone:** the `entail` capability already exists in `src/lib/ai/config.ts`. A checker from a different lab does not share Muse's blind spots, it is fast and cheap, and the schema is enforced while the model generates.
- **Honest limits:** Japanese quality is UNVERIFIED, so run it against the existing fixtures first. It earns no "use of Meta's AI" points, though it helps "technical depth". It needs a new consent line (see the end of this section).

**2. A faster Meta model for the live follow-up agent: Muse Glimmer 30B.** Modal Dedicated Endpoint `meta-models/Muse-Glimmer-30B`, or Fireworks dedicated `accounts/fireworks/models/muse-glimmer-30b`, with `Reasoning strength: low` in the system prompt.
- **Speed:** the only figure is Meta's own card: 233 tokens/s on one RTX 5090 with DFlash speculation (llama.cpp, batch 1). Data-centre speed is **UNVERIFIED**.
- **Cost (estimate):** BF16 needs about 60 GB of weights, so an A100 80GB ($2.50/h) or H100 ($3.95/h) on Modal. A 4-hour demo window costs about $10–16 and fits inside Modal plan credit, because Dedicated Endpoints are paid from compute credit. Fireworks costs $8/h on an H100. Cold start: **UNVERIFIED**, so warm it before the demo.
- **Why it beats Muse alone:** it keeps the agent on a Meta model while cutting the 40–80 s wait if it really runs at that speed.
- **Fallback:** if a dedicated GPU is too much hassle, use option 1's serverless DeepSeek or GLM Flash with reasoning off. Not Meta, but per token and no cold start.
- **Not worth it:** a Llama 3.x or 4 model. It is dedicated-only too, older, and gives no advantage over Glimmer.

**3. Cross-lingual search and "truthful layers" built from approved quotes.** Fireworks `fireworks/qwen3-embedding-8b` ($0.10 per 1M), plus `fireworks/qwen3-reranker-8b` ($0.20 per 1M) for search.
- **Cost (estimate):** 1,000 statements of about 60 tokens each comes to about $0.006.
- **What it adds:** an English query such as "cash only" or "since Showa" finds Japanese quotes, and clustering proposes candidate layers.
- **Rule:** an editor names and accepts each layer. Every pin opens the owner's exact quote, and nothing is generated.
- **Honest limit:** with only dozens of statements, the owner or interviewer tagging by hand may be as good. Treat this as a demo nicety, not core.

**4. A Meta audio cross-check: "was this quote actually said?"** Baseten `meta-models/muse-spark-open` with `audio_url`, or Modal Shared Muse Spark Open.
- **How:** send a clip of 5 minutes or less with the approved Japanese quote, and ask the model to confirm or deny.
- **Why:** a second, audio-grounded Meta check on top of the text-exact-match rule, and good for the Meta score.
- **Limits:** reasoning is always on, so expect Muse-like latency. There is no structured output on Baseten. The audio token cost is UNVERIFIED. Modal plan credit does not cover Shared Endpoints. This is an experiment, not something for the deadline.

**5. A second transcriber that flags disagreements.** Whisper large-v3 or kotoba-whisper v2.2 (see 07) on Modal (A10 at $1.10/h or L4 at $0.80/h), started from the batched-whisper example with Japanese set.
- **How:** serve it through vLLM's `/v1/audio/transcriptions` as a Modal Server, so it plugs into `TRANSCRIBE_BASE_URL` and stores no payload.
- **Cost (estimate):** cents per interview, covered by the $30 credit.
- **Why:** where Muse Voice and Whisper disagree, the interviewer gets a "listen again" flag.
- **Honest limits:** Whisper also repeats and hallucinates on silence. A simple fix that removes repeated n-grams is cheaper for the 2–4 repeats per 42 s. Replacing Muse Voice would cost Meta points. Do this after the hackathon.

**6. Prompt-injection screening.** Llama Prompt Guard 2 86M on a Modal CPU or T4 (Llama 4 Community License, 512-token windows, 92.4 ms on an A100 [S58]).
- **Why:** cheap, from Meta, and it shows defence in depth.
- **Honest limits:** Japanese is not in its evaluation languages [S58]. Noren's main defences are structural: quotes must match the transcript exactly, the owner approves each sentence, and the agent has only suggestion tools. So this is a "later". If it is added, show its result as a flag, never as a block.

**Not worth it now:**
- Swapping Muse Spark 1.3 for Muse Spark Open on these hosts. There is no speed evidence, reasoning cannot be turned off on Baseten, and structured output is missing on Baseten.
- Fireworks Whisper: the pages are gone.
- Any fine-tuning. Fireworks' free Glimmer SFT ends 2026-11-30, but training on owners' words is outside their consent.

**Consent text needed for any new host.** Name the host, then quote it:
- **Fireworks** ToS §3.6: "We will not use your Content to train our own models or to improve the Service."
- **Baseten** T&C §6.3: no use of Customer Content or Model Outputs "to train, fine-tune, or otherwise develop" models.
- **Modal** Terms §5.5(4): no training "using Customer Data" without written consent.

For all three, say that processing happens in the US or worldwide, not in Japan, unless you pay for a Fireworks Tokyo dedicated deployment or a Modal `jp` container.

---

## Sources

- [S1] Fireworks docs index — https://docs.fireworks.ai/llms.txt
- [S2] Fireworks structured outputs (base URL in example) — https://docs.fireworks.ai/structured-responses/structured-response-formatting.md
- [S3] Fireworks pricing — https://fireworks.ai/pricing
- [S4] Fireworks serverless pricing — https://docs.fireworks.ai/serverless/pricing.md
- [S5] Fireworks Muse Spark Open model page — https://app.fireworks.ai/models/fireworks/muse-spark-open
- [S6] Fireworks DeepSeek V4.1 Flash 1017 page — https://app.fireworks.ai/models/fireworks/deepseek-v4p1-flash-1017
- [S7] Fireworks US-only serverless — https://docs.fireworks.ai/serverless/us-only-serverless.md
- [S8] Fireworks "Which model should I use?" (updated October 2026) — https://docs.fireworks.ai/guides/recommended-models.md
- [S9] Fireworks video and audio inputs — https://docs.fireworks.ai/guides/video-audio-inputs.md
- [S10] Fireworks Muse Glimmer 30B page — https://app.fireworks.ai/models/fireworks/muse-glimmer-30b
- [S11] Fireworks Llama 3.3 70B page — https://app.fireworks.ai/models/fireworks/llama-v3p3-70b-instruct
- [S12] Fireworks Llama 4 Maverick page — https://app.fireworks.ai/models/fireworks/llama4-maverick-instruct-basic
- [S13] Fireworks serverless overview (lifecycle) — https://docs.fireworks.ai/serverless/overview.md
- [S14] Fireworks tool calling — https://docs.fireworks.ai/guides/function-calling.md
- [S15] = S2
- [S16] Fireworks serverless modes — https://docs.fireworks.ai/serverless/serverless-modes.md
- [S17] Fireworks rate limits — https://docs.fireworks.ai/serverless/rate-limits.md
- [S18] Fireworks zero data retention — https://docs.fireworks.ai/guides/security_compliance/data_handling.md
- [S19] Fireworks Terms of Service PDF (Last Updated July 10, 2026), via https://fireworks.ai/terms-of-service → https://cdn.sanity.io/files/pv37i0yn/production/60909f1a2f0cae74deb6ba7fc0f6eda8ab3bac4b.pdf
- [S20] Fireworks data security — https://docs.fireworks.ai/guides/security_compliance/data_security.md
- [S21] Fireworks regions — https://docs.fireworks.ai/deployments/regions.md
- [S22] = S3 (GPU, fine-tuning, region premium)
- [S23] Fireworks embeddings and reranking — https://docs.fireworks.ai/guides/querying-embeddings-models.md
- [S24] Qwen3-Embedding-8B model card — https://huggingface.co/Qwen/Qwen3-Embedding-8B
- [S25] Muse Glimmer model card — https://huggingface.co/meta-models/Muse-Glimmer-30B ; Fireworks fine-tuning models — https://docs.fireworks.ai/fine-tuning/models.md
- [S26] Baseten Model APIs overview — https://docs.baseten.co/inference/model-apis/overview.md
- [S27] Baseten reasoning controls — https://docs.baseten.co/inference/model-apis/reasoning.md
- [S28] Baseten pricing — https://www.baseten.co/pricing/
- [S29] Baseten model library — https://www.baseten.co/library/
- [S30] Baseten docs index (Llama examples) — https://docs.baseten.co/llms.txt
- [S31] Baseten Model API deprecation — https://docs.baseten.co/inference/model-apis/deprecation.md
- [S32] Baseten function calling — https://docs.baseten.co/inference/function-calling.md
- [S33] Baseten structured outputs — https://docs.baseten.co/inference/structured-outputs.md
- [S34] Baseten Model API audio input — https://docs.baseten.co/inference/model-apis/audio.md
- [S35] Baseten Whisper library page — https://www.baseten.co/library/whisper/
- [S36] Qwen3-ASR model card — https://huggingface.co/Qwen/Qwen3-ASR-1.7B
- [S37] Baseten voice inference performance — https://docs.baseten.co/inference/audio/performance.md
- [S38] Baseten secure model inference — https://docs.baseten.co/observability/security.md
- [S39] Baseten Terms and Conditions (2026-09-15) — https://www.baseten.co/terms-and-conditions
- [S40] Baseten DPA — https://www.baseten.co/dpa/
- [S41] Baseten regional deployments — https://docs.baseten.co/deployment/regional-deployments.md
- [S42] Modal Endpoints — https://modal.com/docs/guide/endpoints.md
- [S43] Modal supported models — https://modal.com/docs/guide/supported-models.md
- [S44] Modal library, Muse Spark Open — https://modal.com/library/meta/muse-spark-open
- [S45] Modal Shared Endpoints — https://modal.com/docs/guide/shared-endpoints.md
- [S46] Modal security and privacy (retention table, ZDR) — https://modal.com/docs/guide/security.md
- [S47] Modal library, Muse Glimmer 30B — https://modal.com/library/meta/muse-glimmer-30b-bf16
- [S48] Modal docs index (examples) — https://modal.com/llms.txt
- [S49] Modal batched Whisper example — https://modal.com/docs/examples/batched_whisper.md
- [S50] Modal Kyutai streaming STT example — https://modal.com/docs/examples/streaming_kyutai_stt.md
- [S51] vLLM online serving (Transcriptions API) — https://docs.vllm.ai/en/latest/serving/online_serving/
- [S52] Modal pricing — https://modal.com/pricing
- [S53] Modal Dedicated Endpoints — https://modal.com/docs/guide/dedicated-endpoints.md
- [S54] Modal Terms (Effective May 2026) — https://modal.com/legal/terms
- [S55] Modal region selection — https://modal.com/docs/guide/region-selection.md
- [S56] Modal data residency — https://modal.com/docs/guide/data-residency.md
- [S57] Hugging Face API search, `meta-models/Muse-Spark-Open-816B-A42B` (gated) — https://huggingface.co/api/models?search=muse-spark
- [S58] Llama Prompt Guard 2 86M model card — https://huggingface.co/meta-llama/Llama-Prompt-Guard-2-86M
