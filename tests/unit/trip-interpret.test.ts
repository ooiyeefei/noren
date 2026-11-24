import { describe, expect, it } from "vitest";
import { scriptedModel } from "../fixtures/planner";
import { interpretTrip } from "../../src/lib/trip/interpret";

const outline = [{ day: 1, slot: "1:turn", placeName: "Test Garden", kind: "stop" }];
const input = (text: string) => ({
  messages: [{ role: "user" as const, text }],
  outline,
  language: "en" as const,
});
const call = (proposals: unknown[], questions: string[] = []) => [
  { name: "submit", input: { proposals, questions } },
];

describe("interpretTrip", () => {
  it("sends the latest words, outline and vocabulary without extra party fields", async () => {
    const model = scriptedModel([
      ({ prompt }) => {
        const encoded = JSON.stringify(prompt);
        for (const text of ["My mum loves gardens", "Test Garden", "step-free", "nature"]) {
          expect(encoded).toContain(text);
        }
        expect(encoded).not.toContain("Private traveller");
        return call([{ about: "My mum", kind: "like", tag: "nature", saidAs: "loves gardens" }]);
      },
    ]);
    const request = { ...input("My mum loves gardens"), party: { label: "Private traveller" } };
    await expect(interpretTrip(request, { model })).resolves.toEqual({
      state: "ai",
      proposals: [{ about: "My mum", kind: "like", tag: "nature", saidAs: "loves gardens" }],
      questions: [],
      ops: [],
    });
  });

  it("drops unsupported claims and suggestions whose evidence is missing or only in an earlier turn", async () => {
    const model = scriptedModel([
      () =>
        call([
          { about: "my mum", kind: "like", tag: "nature", saidAs: "loves gardens" },
          { about: "my mum", kind: "like", tag: "time-travel", saidAs: "likes coffee" },
          { about: "invented alias", kind: "like", tag: "coffee", saidAs: "likes coffee" },
          { about: "my mum", kind: "like", tag: "coffee", saidAs: "likes coffee" },
        ]),
    ]);
    const request = input("my mum likes coffee");
    request.messages.unshift({ role: "user", text: "my mum loves gardens" });
    const reply = await interpretTrip(request, { model });
    expect(reply.proposals).toEqual([
      { about: "my mum", kind: "like", tag: "coffee", saidAs: "likes coffee" },
    ]);
  });

  it("returns the practical rule without returning the typed condition", async () => {
    const model = scriptedModel([
      () =>
        call([
          { about: "My mum", kind: "rule", tag: "step-free", saidAs: "My mum has arthritis" },
          { about: "arthritis", kind: "rule", tag: "sit-often", saidAs: "has arthritis" },
        ]),
    ]);
    const reply = await interpretTrip(input("My mum has arthritis and needs a seat"), { model });
    expect(reply.proposals).toContainEqual({
      about: "My mum",
      kind: "rule",
      tag: "step-free",
      saidAs: "",
    });
    expect(JSON.stringify(reply)).not.toContain("arthritis");
  });

  it("keeps at most six proposals and three known, distinct question ids", async () => {
    const tags = ["nature", "history", "art", "coffee", "craft", "music", "food"];
    const model = scriptedModel([
      () =>
        call(
          tags.map((tag) => ({ about: "", kind: "like", tag, saidAs: tag })),
          [
            "invented question",
            "stretch-break",
            "stretch-break",
            "entrance-steps",
            "after-lunch-rest",
            "short-walk",
          ],
        ),
    ]);
    const reply = await interpretTrip(input(tags.join(" ")), { model });
    expect(reply.proposals).toHaveLength(6);
    expect(reply.questions.map(({ id }) => id)).toEqual([
      "stretch-break",
      "entrance-steps",
      "after-lunch-rest",
    ]);
    expect(reply.questions[0]).toMatchObject({
      ifYes: { kind: "limit", tag: "stretch", minutes: 90 },
      ifNo: { kind: "limit", tag: "stretch", minutes: 120 },
    });
  });

  it("returns empty lists when the model fails or sends prose", async () => {
    for (const model of [scriptedModel([]), scriptedModel([() => "text"])]) {
      await expect(interpretTrip(input("A short walk, please"), { model })).resolves.toEqual({
        state: "plain",
        proposals: [],
        questions: [],
        ops: [],
      });
    }
  });
});
