import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NewTripView, STEPS, type NewTripViewProps } from "@/components/trip/new-trip-container";
import { PartyView, type PartyViewProps } from "@/components/trip/party-container";
import { PartyStep, nextKey } from "@/components/trip/party-step";
import { RouteStep, roadTowns } from "@/components/trip/route-step";
import { RulesReadback, rulesByTag } from "@/components/trip/rules-readback";
import { TravelStep } from "@/components/trip/travel-step";
import { TravellerCard } from "@/components/trip/traveller-card";
import { TripsView } from "@/components/trip/trips-view";
import {
  blankParty,
  blankTrip,
  patchParty,
  patchTrip,
  resumable,
  tripGroup,
  withDraft,
  withDays,
  type TripPageRegion,
} from "@/components/trip/use-trips";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";
import { tripMessages } from "@/lib/i18n/messages/trip";
import { requireTripDoor, tripDoor } from "@/lib/convex/trip-gate";
import { PRIVATE_SECTIONS } from "@/lib/seo/site";
import { getRegionConfig } from "@/lib/region/registry";
import { buildTripRequest } from "@/lib/trip/snapshot";
import {
  TRIP_STORAGE_KEY,
  createTripStore,
  deleteTrip,
  type StoredParty,
  type StoredTrip,
} from "@/lib/trip/storage";

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: vi.fn() }));
vi.mock("convex/nextjs", () => ({ fetchQuery: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const malaysia = getRegionConfig("malaysia-west");
if (!malaysia) throw new Error("malaysia-west region file missing");
// Switched off in the region file, so the pages are tested with its settings passed in.
const region: TripPageRegion = {
  id: malaysia.id,
  towns: malaysia.towns,
  roads: malaysia.roads,
  trip: malaysia.trip,
};
const guesses = malaysia.trip!.guesses;

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

/** What an assistive tool needs: every field has a label, every button has a name. */
function accessibilityFaults(html: string): string[] {
  const faults: string[] = [];
  const labelled = new Set([...html.matchAll(/<label[^>]*for="([^"]+)"/g)].map((m) => m[1]));
  for (const match of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    const attrs = match[2] ?? "";
    const id = /\sid="([^"]+)"/.exec(attrs)?.[1];
    const named = /aria-label="[^"]+"/.test(attrs) || (id !== undefined && labelled.has(id));
    // A field inside a label element is named by it.
    const before = html.slice(0, match.index);
    const inside = before.lastIndexOf("<label") > before.lastIndexOf("</label>");
    if (!named && !inside) faults.push(`${match[1]} without a name: ${attrs.trim()}`);
  }
  for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    const name = text(match[2] ?? "").trim() || /aria-label="([^"]+)"/.exec(match[1] ?? "")?.[1];
    if (!name) faults.push(`button without a name: ${match[1]}`);
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length > 0) faults.push(`duplicate ids: ${dup.join(", ")}`);
  return faults;
}

const party = (over: Partial<StoredParty> = {}): StoredParty => ({
  ...blankParty("p1"),
  ...over,
});
const trip = (over: Partial<StoredTrip> = {}): StoredTrip => ({
  ...blankTrip("tr1", "p1", region.id),
  ...over,
});
const mum = {
  key: "t1",
  label: "Mum",
  ageBand: "older" as const,
  rules: ["step-free", "halal"],
  likes: ["history"],
  skips: [],
  rests: { after: "lunch" as const, minutes: 60 },
};
const little = {
  key: "t2",
  label: "the little one",
  ageBand: "toddler" as const,
  rules: ["halal"],
  likes: [],
  skips: [],
};

const noop = () => undefined;
function newTripProps(over: Partial<NewTripViewProps> = {}): NewTripViewProps {
  return {
    locale: "en",
    region,
    trip: trip(),
    party: party(),
    step: "route",
    canKeep: true,
    onStep: noop,
    onTripChange: noop,
    onPartyChange: noop,
    onPlan: noop,
    ...over,
  };
}
function partyProps(over: Partial<PartyViewProps> = {}): PartyViewProps {
  return {
    locale: "en",
    region,
    trip: trip({ start: "kuala-lumpur", end: "george-town", days: 3 }),
    party: party({ travellers: [mum, little] }),
    canKeep: true,
    confirming: false,
    deleted: false,
    onTripChange: noop,
    onPartyChange: noop,
    onAskDelete: noop,
    onCancelDelete: noop,
    onDelete: noop,
    ...over,
  };
}
const memoryDevice = () => {
  const items = new Map<string, string>();
  return {
    items,
    storage: () => ({
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    }),
  };
};

describe("the questions", () => {
  it("can all be skipped, in any order, with Plan now on every step", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const m = tripMessages[locale];
      for (const step of STEPS) {
        const html = render(<NewTripView {...newTripProps({ locale, step })} />);
        expect(html).toContain(step === "check" ? m.readbackConfirm : `>${m.planNow}<`);
        expect(html).toContain(m.planNow.slice(0, 3));
        if (step !== "check") expect(html).toContain(`>${m.skip}<`);
        // Every step can be visited from the step list, so the order is the organiser's.
        for (const label of [m.stepRoute, m.stepPurpose, m.stepParty, m.stepTravel, m.stepCheck]) {
          expect(text(html)).toContain(label);
        }
      }
    }
  });

  it("says that a skipped question costs nothing and answers are saved as given", () => {
    expect(text(render(<NewTripView {...newTripProps()} />))).toContain(
      "Each answer is saved on this phone as you give it",
    );
  });

  it("saves each answer to the device as it is given, and resumes where it was left", () => {
    const device = memoryDevice();
    const store = createTripStore({ storage: device.storage });
    const draft = trip();
    const owner = party();
    store.update((d) => patchTrip(withDraft(d, draft, owner), draft.id, { start: "ipoh" }));
    // A new tab reads the same device and finds the draft unplanned.
    const again = createTripStore({ storage: device.storage });
    expect(resumable(again.get())?.start).toBe("ipoh");
    again.update((d) => patchTrip(d, draft.id, { purpose: "Slow days, no rush" }));
    store.reload();
    expect(store.get().trips[0]?.purpose).toBe("Slow days, no rush");
    expect(device.items.has(TRIP_STORAGE_KEY)).toBe(true);
  });

  it("asks for the route first when Plan now is pressed without one", () => {
    const html = render(<NewTripView {...newTripProps({ problem: "needs_route" })} />);
    expect(text(html)).toContain("Noren needs to know where you start and end");
    expect(html).toContain('role="alert"');
  });

  it("can make a plan from the route alone (FR-306)", () => {
    const only = trip({ start: "kuala-lumpur", end: "george-town", days: 2 });
    const request = buildTripRequest(only, party(), region as never);
    expect(request.party.travellers).toEqual([]);
    expect(request.party.guessed).toEqual(["stretch", "dayDrive", "meals", "fullness"]);
    expect(request.start).toBe("kuala-lumpur");
  });
});

describe("the route", () => {
  it("offers towns by name from the region file, once for each road point, and no free text", () => {
    const towns = roadTowns(region, "en");
    expect(towns.length).toBeGreaterThan(5);
    expect(new Set(towns.map((t) => t.id)).size).toBe(towns.length);
    expect(towns.find((t) => t.id === "george-town")?.name).toBe(
      malaysia.towns?.find((t) => t.id === "george-town")?.names.en,
    );
    const html = render(
      <RouteStep
        locale="en"
        region={region}
        trip={trip({ days: 3, nights: ["ipoh", "taiping"] })}
        onChange={noop}
      />,
    );
    expect(html).not.toMatch(/type="text"/);
    // Kuala Lumpur has no town in the region file yet; it is offered by its road point's own name.
    expect(towns.find((t) => t.id === "kuala-lumpur")?.name).toBe("Kuala Lumpur");
    expect(towns.some((t) => /rest-area|layby/.test(t.id))).toBe(false);
    expect(html).toContain("Where does it start?");
    expect(html).toContain("Night 1");
    expect(accessibilityFaults(html)).toEqual([]);
  });

  it("lets Noren choose where the party sleeps unless told otherwise", () => {
    const html = render(
      <RouteStep locale="en" region={region} trip={trip({ days: 3 })} onChange={noop} />,
    );
    expect(html).toMatch(/name="nights-mode"[^>]*checked/);
    expect(text(html)).toContain("Let Noren choose where we sleep");
  });

  it("drops what no longer fits when the days change", () => {
    const t = trip({ days: 3, nights: ["ipoh", "taiping"] });
    expect(withDays(t, 2).nights).toBeUndefined();
    expect(withDays(t, 3).nights).toEqual(["ipoh", "taiping"]);
    const device = memoryDevice();
    const store = createTripStore({ storage: device.storage });
    const owner = party({ travellers: [{ ...mum, days: [1, 2, 3] }] });
    store.update((d) => withDraft(d, t, owner));
    store.update((d) => patchTrip(d, t.id, withDays(t, 2)));
    expect(store.get().parties[0]?.travellers[0]?.days).toBeUndefined();
  });

  it("says there are no roads when the region has none", () => {
    const html = render(
      <RouteStep
        locale="en"
        region={{ ...region, roads: undefined }}
        trip={trip()}
        onChange={noop}
      />,
    );
    expect(text(html)).toContain("No roads are loaded");
  });
});

describe("the party", () => {
  it("says Noren knows nothing about the party yet, and where the description is kept", () => {
    const html = text(
      render(<PartyStep locale="en" party={party()} tripDays={2} onChange={noop} />),
    );
    expect(html).toContain("Noren knows nothing about your party yet");
    expect(html).toContain("stays on this phone");
    expect(html).toContain("no names or labels");
    expect(html).toContain("An AI service is sent nothing from these screens");
  });

  it("gives each traveller a card with a label hint, an age band, and separate lists", () => {
    const html = render(
      <TravellerCard locale="en" traveller={mum} tripDays={3} onChange={noop} onRemove={noop} />,
    );
    const words = text(html);
    expect(words).toContain("A nickname is fine");
    for (const legend of ["Must-haves", "Likes", "Would rather skip", "Needs a rest after lunch"]) {
      expect(words).toContain(legend);
    }
    expect(words).toContain("A like never rules a place out");
    expect(words).toContain("Day 3");
    // Nothing asks for a legal name, a date of birth, a diagnosis or a reason.
    for (const banned of [
      /legal name/i,
      /date of birth/i,
      /diagnos/i,
      /reason/i,
      /birthday/i,
      /type="date"/,
    ]) {
      expect(html).not.toMatch(banned);
    }
    expect(html).toContain('maxLength="40"');
    expect(accessibilityFaults(html)).toEqual([]);
  });

  it("hides the days list for a one-day trip and keeps keys apart", () => {
    const html = render(
      <TravellerCard locale="en" traveller={mum} tripDays={1} onChange={noop} onRemove={noop} />,
    );
    expect(text(html)).not.toContain("Which days are they on");
    expect(nextKey(party({ travellers: [mum, little] }))).toBe("t3");
    expect(nextKey(party({ travellers: [little] }))).toBe("t1");
    const full = party({
      travellers: Array.from({ length: 8 }, (_, i) => ({ ...little, key: `t${i + 1}` })),
    });
    expect(nextKey(full)).toBeUndefined();
    expect(
      text(render(<PartyStep locale="en" party={full} tripDays={2} onChange={noop} />)),
    ).toContain("as many as one trip can hold");
  });

  it("holds no count, score or ranking of anyone", () => {
    const html = text(
      render(<PartyView {...partyProps()} />) +
        render(
          <RulesReadback
            locale="en"
            party={party({ travellers: [mum, little] })}
            onConfirm={noop}
            onChange={noop}
          />,
        ),
    );
    expect(html).not.toMatch(/\b\d+ (travellers|people|members)\b/i);
    expect(html).not.toMatch(/score|rank|best|top \d/i);
  });
});

describe("how you travel", () => {
  it("names Noren's starting values as guesses, and says so when the organiser sets one", () => {
    const html = render(
      <TravelStep locale="en" party={party()} guesses={guesses} onChange={noop} />,
    );
    const words = text(html);
    expect(words.match(/It is only a guess/g)?.length).toBe(5);
    expect(words).toContain(`${guesses.stretchMinutes} minutes`);
    expect(words).toContain(`${guesses.lunch}`);
    expect(words).toContain("Steady");
    expect(words).not.toContain("You set this");
    const set = text(
      render(
        <TravelStep
          locale="en"
          party={party({
            limits: { stretchMinutes: 90 },
            meals: { lunch: "13:00" },
            fullness: "light",
          })}
          guesses={guesses}
          onChange={noop}
        />,
      ),
    );
    expect(set.match(/You set this/g)?.length).toBe(3);
    expect(set.match(/It is only a guess/g)?.length).toBe(2);
    expect(set).toContain("Use Noren's guess");
    expect(accessibilityFaults(html)).toEqual([]);
  });

  it("keeps the times set for prayer, rest or work with a name for each remove button", () => {
    const html = render(
      <TravelStep
        locale="en"
        party={party({ needs: [{ kind: "prayer", at: "13:15", minutes: 20 }] })}
        guesses={guesses}
        onChange={noop}
      />,
    );
    expect(text(html)).toContain("A place to pray, 20 minutes from 13:15");
    expect(text(html)).toContain("Remove A place to pray at 13:15");
    expect(accessibilityFaults(html)).toEqual([]);
  });

  it("clears a value back to the guess without leaving an empty setting", () => {
    const updates: Partial<StoredParty>[] = [];
    const p = party({ limits: { stretchMinutes: 90 } });
    // The pure shape the step hands back is the party's own patch; clearing the only limit removes it.
    updates.push({ limits: undefined });
    const device = memoryDevice();
    const store = createTripStore({ storage: device.storage });
    store.update((d) => withDraft(d, trip(), p));
    store.update((d) => patchParty(d, p.id, updates[0] ?? {}));
    expect(store.get().parties[0]?.limits).toBeUndefined();
  });
});

describe("the read-back", () => {
  it("groups the must-haves by rule, not by person", () => {
    const p = party({ travellers: [mum, little] });
    expect(rulesByTag(p)).toEqual([
      { tag: "step-free", who: ["Mum"] },
      { tag: "halal", who: ["Mum", "the little one"] },
    ]);
    const html = text(
      render(<RulesReadback locale="en" party={p} onConfirm={noop} onChange={noop} />),
    );
    expect(html).toContain("No stairs: for Mum");
    expect(html).toContain("everyone");
    expect(html).toContain("That is right. Plan now");
    expect(html).toContain("Change something");
  });

  it("says so plainly when there are no must-haves", () => {
    const html = text(
      render(<RulesReadback locale="en" party={party()} onConfirm={noop} onChange={noop} />),
    );
    expect(html).toContain("No must-haves yet");
    expect(html).toContain("knows nothing about your party");
  });

  it("is reached through the last step", () => {
    const html = render(
      <NewTripView {...newTripProps({ step: "check", party: party({ travellers: [mum] }) })} />,
    );
    expect(text(html)).toContain("Check this before the first plan");
    expect(accessibilityFaults(html)).toEqual([]);
  });
});

describe("the list", () => {
  const trips = [
    trip({ id: "a", status: "finished", start: "ipoh", end: "taiping", days: 2 }),
    trip({ id: "b", start: "kuala-lumpur", end: "george-town", days: 3, startDate: "2026-12-20" }),
    trip({ id: "c" }),
  ];
  const planned = {
    ...trips[1]!,
    plan: { days: [], unmet: [], done: [], skipped: [] },
    seed: "s",
  } as StoredTrip;
  const underWay = { ...planned, id: "d", status: "under_way" } as StoredTrip;

  it("shows trips under way first, then planned, not yet planned and finished", () => {
    const list = [trips[0]!, trips[2]!, planned, underWay];
    expect(list.map(tripGroup)).toEqual(["finished", "notPlanned", "planned", "underWay"]);
    const html = render(<TripsView locale="en" region={region} trips={list} canKeep />);
    const order = ["Under way", "Planned", "Not planned yet", "Finished"].map((h) =>
      html.indexOf(`>${h}<`),
    );
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain('href="/en/trip/new"');
    expect(html).toContain('href="/en/trip/d/party"');
    expect(html).toContain("Route not chosen yet");
    expect(accessibilityFaults(html)).toEqual([]);
  });

  it("says trips are kept on this phone, and what is sent", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const html = text(render(<TripsView locale={locale} region={region} trips={[]} canKeep />));
      expect(html).toContain(tripMessages[locale].keptOnPhone);
      expect(html).toContain(tripMessages[locale].keptDetail);
      expect(html).toContain(tripMessages[locale].noTrips);
    }
  });

  it("warns when the browser keeps nothing", () => {
    expect(render(<TripsView locale="en" region={region} trips={[]} canKeep={false} />)).toContain(
      'role="alert"',
    );
  });
});

describe("the party page", () => {
  it("shows everything held in one place: the trip, the party, where it is kept, and delete", () => {
    const html = render(<PartyView {...partyProps()} />);
    const words = text(html);
    for (const heading of ["Where this is kept", "The trip", "The party", "Delete"]) {
      expect(words).toContain(heading);
    }
    expect(words).toContain("Mum");
    expect(words).toContain("the little one");
    expect(words).toContain("Delete this trip");
    expect(accessibilityFaults(html)).toEqual([]);
  });

  it("asks before deleting, and says what was deleted afterwards", () => {
    const asking = text(render(<PartyView {...partyProps({ confirming: true })} />));
    expect(asking).toContain("This cannot be undone");
    expect(asking).toContain("Yes, delete it");
    expect(text(render(<PartyView {...partyProps({ deleted: true })} />))).toContain("Deleted.");
  });

  it("deletes the trip and its party together", () => {
    const device = memoryDevice();
    const store = createTripStore({ storage: device.storage });
    const t = trip({ id: "x" });
    const p = party({ travellers: [mum] });
    store.update((d) => withDraft(d, t, p));
    store.update((d) => deleteTrip(d, "x"));
    expect(store.get()).toMatchObject({ trips: [], parties: [] });
  });

  it("says a trip is kept on the phone it was planned on when this phone holds none", () => {
    const html = text(render(<PartyView {...partyProps({ trip: undefined, party: undefined })} />));
    expect(html).toContain("This trip is not on this phone");
    expect(html).toContain("kept on the phone it was planned on");
  });

  it("mentions a private link when the trip has one", () => {
    const code = "a".repeat(24);
    const html = text(render(<PartyView {...partyProps({ trip: trip({ shareCode: code }) })} />));
    expect(html).toContain("This trip has a private link");
  });
});

describe("the words", () => {
  it("are in both languages for every key, with no jargon or provider names", () => {
    const en = Object.keys(tripMessages.en).sort();
    expect(Object.keys(tripMessages.ja).sort()).toEqual(en);
    for (const locale of SUPPORTED_LOCALES as readonly Locale[]) {
      for (const [key, value] of Object.entries(tripMessages[locale])) {
        expect(value, key).not.toBe("");
        expect(value, key).not.toMatch(
          /\bslot\b|hard rule|OpenAI|Anthropic|Claude|Gemini|Meta\b|Apify|Clerk|Convex/i,
        );
      }
    }
    // The same {placeholders} in both.
    for (const key of en as (keyof typeof tripMessages.en)[]) {
      const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(holes(tripMessages.ja[key]), key).toEqual(holes(tripMessages.en[key]));
    }
  });

  it("render every page in Japanese without an English fallback showing", () => {
    const html = text(render(<NewTripView {...newTripProps({ locale: "ja", step: "party" })} />));
    expect(html).toContain(tripMessages.ja.partyIntro);
    expect(html).not.toContain(tripMessages.en.partyIntro);
  });
});

describe("the door", () => {
  it("is shut by default: off is a 404 for everyone", () => {
    for (const person of [null, {}, { trip: true }])
      expect(tripDoor("off", person)).toBe("not_found");
  });

  it("opens a trial only to a person whose trip flag is exactly true, signed in or not", () => {
    expect(tripDoor("trial", { trip: true })).toBe("open");
    expect(tripDoor("trial", { trip: false })).toBe("not_found");
    // The field is added to people.current elsewhere; a missing field fails closed.
    expect(tripDoor("trial", {})).toBe("not_found");
    expect(tripDoor("trial", null)).toBe("not_found");
  });

  it("sends a signed-out visitor to sign in when trips are open", () => {
    expect(tripDoor("open", null)).toBe("sign_in");
    expect(tripDoor("open", {})).toBe("open");
  });

  it("answers 404 on this region file, where the switch is off", async () => {
    await expect(requireTripDoor("en", "/trip")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("keeps trips among the private sections", () => {
    expect(PRIVATE_SECTIONS).toContain("trip");
  });
});
