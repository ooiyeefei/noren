/// <reference types="vite/client" />
import type { ApiFromModules } from "convex/server";
import { afterEach, expect, it, vi } from "vitest";
import malaysiaWest from "../regions/malaysia-west.json";
import nagasaki from "../regions/nagasaki.json";
import * as languageModels from "../src/lib/ai/claim-extractor";
import { cellOf } from "../src/lib/geo/geohash";
import { addPerson, addPlace, errorCode, newBackend } from "../tests/convex/fixtures";
import { emptySubmit, scriptedModel } from "../tests/fixtures/planner";
import { api as generatedApi, internal } from "./_generated/api";

const api = generatedApi as typeof generatedApi &
  ApiFromModules<{ places: typeof import("./places") }>;
const modules = import.meta.glob("./**/*.ts");
const regionId = "nagasaki";
const japanSlug = "test-nagasaki-cafe";
const malaysiaSlug = "test-malaysia-cafe";
const japanPin = { lat: 32.7415, lng: 129.8755 };
const malaysiaPin = { lat: malaysiaWest.defaultCenter.lat, lng: malaysiaWest.defaultCenter.lng };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function setup() {
  vi.stubEnv("REGION_ID", regionId);
  vi.stubEnv("REGIONS_PREVIEW", "malaysia-west");
  const b = newBackend(modules);
  const steward = await addPerson(b, "steward", "steward");
  const base = {
    createdBy: steward,
    visibility: "public" as const,
    category: "cafe",
    withPin: false,
  };
  const japan = await addPlace(b, { ...base, regionId, slug: japanSlug });
  const malaysia = await addPlace(b, { ...base, regionId: "malaysia-west", slug: malaysiaSlug });
  await b.run(async ({ db }) => {
    for (const [placeId, pin] of [
      [japan, japanPin],
      [malaysia, malaysiaPin],
    ] as const) {
      await db.insert("pin", { ...pin, placeId, placedBy: steward, placedAt: 0 });
    }
  });
  return { ...b, japan, malaysia };
}

it("keeps Plan my day and walk mode in Nagasaki while Malaysia is on", async () => {
  const b = await setup();
  expect(await b.t.query(api.places.bySlug, { slug: malaysiaSlug })).toMatchObject({
    _id: b.malaysia,
  });

  vi.stubEnv("AI_MODEL_PLAN", "claude-sonnet-5-5");
  vi.stubEnv("ANTHROPIC_API_KEY", "mock-anthropic-key");
  const model = scriptedModel([
    () => [{ name: "search_places", input: { category: "cafe" } }],
    () => [{ name: "submit_plan", input: emptySubmit }],
  ]);
  vi.spyOn(languageModels, "createLanguageModel").mockReturnValue(model);
  await b.as("steward").action(api.plannerActions.ask, {
    turns: [{ role: "user", text: "Which cafes are on the map?" }],
    memory: { avoid: [], interests: [], done: [] },
    start: { kind: "neighbourhood", id: "shinchi" },
    language: "en",
  });
  const results = JSON.stringify(
    model.doGenerateCalls[1]?.prompt.filter(({ role }) => role === "tool"),
  );
  expect(results).toContain(japanSlug);
  expect(results).not.toContain(malaysiaSlug);

  expect((await b.t.query(api.walk.forRegion, { regionId })).map(({ slug }) => slug)).toEqual([
    japanSlug,
  ]);
});

it("selects Nagasaki collection places only from the Nagasaki region", async () => {
  const b = await setup();
  const neighbourhoodId = "shinchi";
  const names = { ja: "新地中華街", en: "Shinchi" };
  const args = { regionId, neighbourhoodId };
  expect(
    await errorCode(
      b.t.mutation(internal.collection.createSet, {
        ...args,
        names,
        panels: Array.from({ length: nagasaki.collection.panelsPerSet }, () => [malaysiaSlug]),
      }),
    ),
  ).toBe("invalid_input");
  const setId = await b.run(async ({ db }) => {
    const setId = await db.insert("collectionSet", {
      ...args,
      names,
      panelCount: 1,
      status: "live",
    });
    await db.insert("collectionPanel", { setId, index: 0 });
    await db.insert("collectionPlace", { setId, panelIndex: 0, placeId: b.japan });
    return setId;
  });
  expect(await b.t.query(api.collection.forPlace, { placeId: b.malaysia })).toBeNull();
  expect(
    await errorCode(
      b.as("steward").mutation(api.collection.swapPlace, {
        setId,
        panelIndex: 0,
        addPlaceId: b.malaysia,
      }),
    ),
  ).toBe("invalid_input");

  // Simulate a cross-region link from before panel edits checked the set's region.
  await b.run(({ db }) =>
    db.insert("collectionPlace", { setId, panelIndex: 0, placeId: b.malaysia }),
  );
  for (const viewer of [b.t, b.as("steward")]) {
    const set = await viewer.query(api.collection.set, args);
    expect(set?.panels.flatMap(({ places }) => places.map(({ placeId }) => placeId))).toEqual([
      b.japan,
    ]);
  }
});

it("removes a disabled region from the map, slug lookup and town coverage even for a steward", async () => {
  const b = await setup();
  const cells = [cellOf(japanPin), cellOf(malaysiaPin)];
  const steward = b.as("steward");
  expect((await steward.query(api.places.inCells, { cells })).map(({ _id }) => _id)).toEqual([
    b.japan,
    b.malaysia,
  ]);
  expect(await steward.query(api.places.bySlug, { slug: malaysiaSlug })).not.toBeNull();
  expect(await steward.query(api.places.coverage, {})).toHaveLength(
    nagasaki.towns.length + malaysiaWest.towns.length,
  );

  vi.stubEnv("REGIONS_PREVIEW", "");
  expect((await steward.query(api.places.inCells, { cells })).map(({ _id }) => _id)).toEqual([
    b.japan,
  ]);
  expect(await steward.query(api.places.bySlug, { slug: malaysiaSlug })).toBeNull();
  expect(await steward.query(api.places.coverage, {})).toEqual(
    nagasaki.towns.map(({ id, names, center, radiusMetres }) => ({
      id,
      names,
      center,
      radiusMetres,
    })),
  );
});
