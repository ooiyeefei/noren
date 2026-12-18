// Which company a text model setting sends words to, read from the setting's shape alone. It needs
// no key and imports nothing, so Convex queries and mutations can ask before anything is sent.

/** The companies an AI_MODEL_<CAPABILITY> setting can point at (see config.ts). */
export type TextModelProvider = "anthropic" | "gateway" | "meta" | "modal";

const GATEWAY_MODEL = /^[a-z0-9][a-z0-9-]*\/[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const DIRECT_MODEL = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;

/**
 * The provider of a text model setting, by the same rules aiConfig applies: "modal:model" is our
 * Modal endpoint, "meta:model" the Meta Model API, "vendor/model" the Vercel AI Gateway, and a
 * slashless id Anthropic. Null for a value none of them accepts.
 */
export function textModelProvider(setting: string): TextModelProvider | null {
  const id = setting.trim();
  if (id.startsWith("modal:")) return "modal";
  if (id.startsWith("meta:")) return "meta";
  if (GATEWAY_MODEL.test(id)) return "gateway";
  if (DIRECT_MODEL.test(id)) return "anthropic";
  return null;
}
