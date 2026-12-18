import { describe, expect, it } from "vitest";
import { aiConfig } from "@/lib/ai/config";
import { textModelProvider } from "@/lib/ai/model-provider";

describe("textModelProvider", () => {
  it("reads the company from the setting's shape", () => {
    expect(textModelProvider("claude-haiku-5-5")).toBe("anthropic");
    expect(textModelProvider(" claude-sonnet-5-5 ")).toBe("anthropic");
    expect(textModelProvider("meta:muse-spark-1.3")).toBe("meta");
    expect(textModelProvider("modal:noren-glimmer")).toBe("modal");
    expect(textModelProvider("anthropic/claude-haiku-5-5")).toBe("gateway");
  });

  it("is null for a value no rule accepts", () => {
    for (const setting of ["", "two words", "a/b/c", "/model", "vendor/"])
      expect(textModelProvider(setting)).toBeNull();
  });

  it("agrees with the provider aiConfig would call", () => {
    const keys = {
      ANTHROPIC_API_KEY: "mock-anthropic-key",
      AI_GATEWAY_API_KEY: "mock-gateway-key",
      META_API_KEY: "mock-meta-key",
      MODAL_PROXY_TOKEN: "mock-modal-token",
      MODAL_BASE_URL: "https://mock.invalid",
    };
    for (const setting of [
      "claude-haiku-5-5",
      "meta:muse-spark-1.3",
      "modal:noren-glimmer",
      "anthropic/claude-haiku-5-5",
    ]) {
      const result = aiConfig("check_translation", {
        ...keys,
        AI_MODEL_CHECK_TRANSLATION: setting,
      });
      expect(result.ok && result.config.provider).toBe(textModelProvider(setting));
    }
  });
});
