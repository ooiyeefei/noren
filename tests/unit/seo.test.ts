import { afterEach, expect, it, vi } from "vitest";
import { GET as sitemap } from "@/app/sitemap.xml/route";
import { GET as llms } from "@/app/llms.txt/route";

vi.mock("next/server", () => ({ connection: async () => {} }));
const query = vi.hoisted(() => vi.fn());
vi.mock("convex/nextjs", () => ({ fetchQuery: query }));
afterEach(() => {
  vi.unstubAllEnvs();
  query.mockReset();
});

it.each([false, true])(
  "both crawler routes read only enabled regions (preview %s)",
  async (preview) => {
    vi.stubEnv("REGIONS_PREVIEW", preview ? "malaysia-west" : "");
    query.mockImplementation(async (_ref, { regionId }) => {
      const place = {
        visibility: "public",
        hasStory: true,
        isMock: false,
        slug: regionId,
        names: [],
      };
      return [
        place,
        { ...place, isMock: true, slug: "demo" },
        { ...place, hasStory: false, slug: "empty" },
      ];
    });
    for (const get of [sitemap, llms]) {
      query.mockClear();
      const response = await get();
      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toContain("/places/nagasaki");
      expect(text.includes("/places/malaysia-west")).toBe(preview);
      expect(text).not.toMatch(/places\/(demo|empty)/);
      expect(query.mock.calls.map(([, args]) => args.regionId)).toEqual(
        preview ? ["nagasaki", "malaysia-west"] : ["nagasaki"],
      );
      if (get === llms) expect(text.includes("West Coast Malaysia")).toBe(preview);
    }
  },
);
