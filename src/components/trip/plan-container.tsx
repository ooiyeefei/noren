"use client";

import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ErrorMessage } from "@/components/layout/error-message";
import { FactTickList } from "@/components/facts/fact-tick-list";
import type { FactVocabularyItem } from "@/components/facts/fact-list";
import { PlaceCheck } from "@/components/place/place-check";
import { useShownAs } from "@/components/place/use-shown-as";
import { displayName, categoryLabel } from "@/lib/connector/present";
import { readLocation } from "@/lib/collection/location";
import { format, localePath, messagesFor, type Locale } from "@/lib/i18n";
import { factMessages } from "@/lib/i18n/messages/facts";
import { tripMessages } from "@/lib/i18n/messages/trip";
import type { PlannerQuote } from "@/lib/planner/reply";
import { getRegionConfig } from "@/lib/region/registry";
import { recordChange, type StoredParty, type StoredTrip } from "@/lib/trip/storage";
import { buildTripRequest, travellerLabels } from "@/lib/trip/snapshot";
import { fillGuesses } from "@/lib/trip/request";
import type {
  ChangeOp,
  KeptStop,
  Pin,
  Plan,
  RegionTripSettings,
  Stop,
} from "@/lib/trip/types";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { PlanView, type NewPin, type PlaceChoice, type StoredPlan } from "./plan-view";
import { quietButtonClass } from "./route-step";
import type { RestsOnDetail, StopInfo, StopLookup } from "./stop-card";
import { patchTrip, useTrips, withDays, type TripPageRegion } from "./use-trips";

// The plan page, wired. The plan, its seed and the organiser's changes live on this phone. What a
// place is called, its quotes and what a met check rests on are read afresh each time the page is
// open, and are never written to the device, so a story that is taken down leaves at once.

type RawStop = {
  placeId: string;
  slug: string;
  names: { lang: string; script: string; value: string; isPrimary: boolean }[];
  category?: string;
  pin: { lat: number; lng: number } | null;
  confirmed: boolean;
  quotes?: PlannerQuote[];
  rests?: Record<string, RestsOnDetail>;
  hours?: { text: string; source: string };
};

// `trips.stops` is the server's query for an open plan; it is not in the generated API until the
// next codegen, so it is referenced by name.
const stopsQuery = makeFunctionReference<"query", { placeIds: string[] }, (RawStop | null)[]>(
  "trips:stops",
);

function useOnline(): boolean {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("online", notify);
      window.addEventListener("offline", notify);
      return () => {
        window.removeEventListener("online", notify);
        window.removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

function useMounted(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
}

/** The stops the engine must leave alone while it changes one thing: all but the slots named. */
export function keepStops(
  plan: Pick<Plan, "days">,
  done: readonly string[],
  except: readonly string[],
): KeptStop[] {
  const finished = new Set(done);
  return plan.days.flatMap((day) =>
    day.items.flatMap((item): KeptStop[] =>
      item.kind !== "stop" ||
      except.includes(item.slot) ||
      item.because.kind === "pin" ||
      !("placeId" in item.place)
        ? []
        : [
            {
              slot: item.slot,
              day: day.index,
              place: item.place,
              hold: finished.has(item.slot) ? "time" : "place",
              at: item.at,
              minutes: item.minutes,
              because: item.because,
            },
          ],
    ),
  );
}

export function planStops(plan: Pick<Plan, "days">): Stop[] {
  return plan.days.flatMap((d) => d.items.filter((i): i is Stop => i.kind === "stop"));
}

function toInfo(raw: RawStop, regionId: string, locale: Locale): StopInfo {
  const region = getRegionConfig(regionId);
  const named = region ? displayName({ names: raw.names as Parameters<typeof displayName>[0]["names"] }, region) : (raw.names[0]?.value ?? "");
  const category = region ? categoryLabel(region, raw.category)?.[locale] : undefined;
  return {
    name: named || raw.slug,
    category,
    slug: raw.slug,
    pin: raw.pin,
    confirmed: raw.confirmed,
    quotes: raw.quotes ?? [],
    hours: raw.hours,
    rests: raw.rests ?? {},
  };
}

function StopTools({
  locale,
  regionId,
  placeId,
  confirmed,
}: {
  locale: Locale;
  regionId: string;
  placeId: string;
  confirmed: boolean;
}) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const confirm = useMutation(api.checks.confirm);
  const report = useMutation(api.checks.report);
  const id = placeId as Id<"place">;
  const [open, setOpen] = useState(false);
  const region = getRegionConfig(regionId);
  const vocabulary: FactVocabularyItem[] = (region?.factVocabulary ?? []).map((item) => ({
    key: item.key,
    labels: item.labels,
    labelsReviewedBy: item.labelsReviewedBy,
  }));
  const factText = messagesFor(factMessages, locale);
  return (
    <div className="space-y-3">
      {!confirmed && (
        <PlaceCheck
          locale={locale}
          fromOpenData
          draftName={`check:${placeId}`}
          actions={{
            signedIn: isLoading ? undefined : isAuthenticated,
            confirm: () => confirm({ placeId: id }),
            report: (problem, note) => report({ placeId: id, problem, note: note || undefined }),
          }}
        />
      )}
      {region?.features.facts && vocabulary.length > 0 && (
        <details
          className="rounded-[10px] border border-line"
          onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
        >
          <summary className="min-h-11 cursor-pointer px-4 py-2 font-bold">{factText.tellUs}</summary>
          <div className="px-4 pb-4">
            {open && <TellUs locale={locale} placeId={id} vocabulary={vocabulary} />}
          </div>
        </details>
      )}
    </div>
  );
}

function TellUs({
  locale,
  placeId,
  vocabulary,
}: {
  locale: Locale;
  placeId: Id<"place">;
  vocabulary: FactVocabularyItem[];
}) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const person = useQuery(api.people.current, isAuthenticated ? {} : "skip");
  const shownAs = useShownAs(person);
  const facts = useQuery(api.facts.forPlace, { placeId });
  const reportFact = useMutation(api.facts.report);
  const removeFact = useMutation(api.facts.remove);
  return (
    <FactTickList
      locale={locale}
      vocabulary={vocabulary}
      actions={{
        signedIn: isLoading ? undefined : isAuthenticated,
        shownAs,
        mine: Object.fromEntries(
          (facts ?? []).flatMap((fact) =>
            fact.basis === "member" && fact.addedByMe
              ? [[fact.key, { factId: fact._id, value: fact.value }]]
              : [],
          ),
        ),
        report: (key, value) => reportFact({ placeId, key, value }),
        remove: (factId) => removeFact({ factId: factId as Id<"placeFact"> }),
      }}
    />
  );
}

function PlaceListLoader({
  regionId,
  on,
  children,
}: {
  regionId: string;
  on: boolean;
  children(places: PlaceChoice[] | undefined): React.ReactNode;
}) {
  const listed = useQuery(api.places.listForMap, on ? { regionId } : "skip");
  const region = getRegionConfig(regionId);
  const places = listed
    ?.filter((place) => !place.isMock && place.pin !== null)
    .map((place) => ({
      placeId: place._id,
      slug: place.slug,
      name: region ? displayName(place, region) : place.slug,
      searchable: place.names.map((name) => name.value),
      pin: place.pin!,
    }));
  return <>{children(on ? places : undefined)}</>;
}

function guessesOf(party: StoredParty, region: RegionTripSettings) {
  try {
    return fillGuesses(party, region).guessed;
  } catch {
    return [];
  }
}

/** The plan page for a trip kept on this phone. */
export function PlanContainer({
  locale,
  region,
  id,
}: {
  locale: Locale;
  region: TripPageRegion;
  id: string;
}): React.JSX.Element {
  const m = messagesFor(tripMessages, locale);
  const mounted = useMounted();
  const online = useOnline();
  const { data, update } = useTrips();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const plan = useAction(api.tripActions.plan);
  const trip = data.trips.find((t) => t.id === id);
  const party = trip && data.parties.find((p) => p.id === trip.partyId);
  const [busy, setBusy] = useState(false);
  const [planError, setPlanError] = useState<unknown>(null);
  const [problem, setProblem] = useState<"failed" | "offline">();
  const [wantPlaces, setWantPlaces] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const started = useRef<string | null>(null);
  const known = useRef(new Map<string, RawStop | null>());
  // The organiser's names for pins added in this visit, until the change is written to the device.
  const newPins = useRef(new Map<string, string>());
  const settings = region as unknown as RegionTripSettings;

  const ids = trip?.plan
    ? [
        ...new Set(
          [
            ...planStops(trip.plan).flatMap((s) => ("placeId" in s.place ? [s.place.placeId] : [])),
            ...trip.pins.flatMap((p) => (p.placeId ? [p.placeId] : [])),
          ].slice(0, 84),
        ),
      ]
    : [];
  const stopRows = useQuery(
    stopsQuery,
    isAuthenticated && ids.length > 0 ? { placeIds: ids } : "skip",
  );
  if (stopRows) ids.forEach((placeId, i) => known.current.set(placeId, stopRows[i] ?? null));

  async function makePlan(next: StoredTrip, from: StoredParty, fresh: boolean) {
    setBusy(true);
    setPlanError(null);
    try {
      const result = await plan({
        request: buildTripRequest(next, from, settings),
        ...(fresh ? {} : next.seed ? { seed: next.seed } : {}),
      });
      update((d) => ({
        ...patchTrip(d, next.id, {
          days: next.days,
          nights: next.nights,
          pins: next.pins,
          plan: { ...(result.plan as Plan), done: [], skipped: [] },
          seed: result.seed,
          avoid: [],
          previous: undefined,
        }),
      }));
    } catch (error) {
      setPlanError(error);
    } finally {
      setBusy(false);
    }
  }

  // The first plan is made when the page opens on a trip with none.
  useEffect(() => {
    if (!trip || !party || trip.plan || isLoading || !isAuthenticated) return;
    const key = `${trip.id}:${attempt}`;
    if (started.current === key) return;
    started.current = key;
    void makePlan(trip, party, false);
    // makePlan reads the latest trip and party through the arguments given here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip?.id, trip?.plan, party?.id, isLoading, isAuthenticated, attempt]);

  // A trip is under way once its start date arrives.
  useEffect(() => {
    if (!trip?.plan || trip.status !== "planning" || !trip.startDate) return;
    const today = new Date().toLocaleDateString("en-CA");
    if (trip.startDate <= today) update((d) => patchTrip(d, trip.id, { status: "under_way" }));
  }, [trip?.id, trip?.plan, trip?.status, trip?.startDate, update]);

  const back = (
    <Link href={localePath(locale, "/trip")} className="inline-flex min-h-11 items-center text-ai underline">
      {m.backToTrips}
    </Link>
  );
  if (!mounted) return <p role="status">{m.planOpening}</p>;
  if (!trip || !party) {
    return (
      <div className="max-w-prose space-y-4" lang={locale}>
        <h2 className="font-sans text-[22px] font-bold">{m.notFoundTitle}</h2>
        <p>{m.otherDevice}</p>
        <p>{m.notHereHelp}</p>
        {back}
      </div>
    );
  }
  if (!trip.plan) {
    return (
      <div className="max-w-prose space-y-4" lang={locale}>
        {planError ? (
          <>
            <p role="alert" className="font-bold text-beni">
              {m.planFailed}
            </p>
            <ErrorMessage error={planError} locale={locale} />
            <button
              type="button"
              className={quietButtonClass}
              onClick={() => {
                setPlanError(null);
                setAttempt((n) => n + 1);
              }}
            >
              {m.planRetry}
            </button>
          </>
        ) : (
          <p role="status">{!online ? m.planOffline : m.planMaking}</p>
        )}
        {back}
      </div>
    );
  }

  const tripPlan: StoredPlan = trip.plan;
  const done = tripPlan.done;
  const regionId = trip.regionId;
  const labels = travellerLabels(party);

  async function change(ops: ChangeOp[], saidAs: string, replaced: { slot: string }[] = []) {
    if (!trip || !party || !trip.plan || !trip.seed) return;
    if (!online) {
      setProblem("offline");
      return;
    }
    setBusy(true);
    setProblem(undefined);
    try {
      const request = buildTripRequest(trip, party, settings, {
        keep: { stops: keepStops(trip.plan, trip.plan.done, replaced.map((r) => r.slot)) },
        ops,
      });
      const result = await plan({ request, seed: trip.seed });
      const next = result.plan as Plan;
      const stillThere = new Set(
        planStops(next).flatMap((s) => ("placeId" in s.place ? [s.place.placeId] : [])),
      );
      const left = replaced.flatMap(({ slot }) => {
        const old = planStops(trip.plan!).find((s) => s.slot === slot);
        return old && "placeId" in old.place && !stillThere.has(old.place.placeId)
          ? [old.place.placeId]
          : [];
      });
      const added = ops.flatMap((op) => (op.op === "add_pin" ? [op.pin] : []));
      update((d) => {
        const current = d.trips.find((t) => t.id === trip.id);
        if (!current) return d;
        const updated = recordChange(
          current,
          {
            plan: {
              ...next,
              done: current.plan?.done ?? [],
              skipped: [
                ...(current.plan?.skipped ?? []),
                ...ops.flatMap((op) => (op.op === "skip" ? [op.slot] : [])),
              ],
            },
            avoid: [...new Set([...current.avoid, ...left])].slice(-60),
            pins: [
              ...current.pins,
              ...added.map((pin) => ({ ...pin, label: newPins.current.get(pin.id) ?? "" })),
            ],
          },
          { at: Date.now(), saidAs, ops, moved: next.moved ?? [] },
        );
        return { ...d, trips: d.trips.map((t) => (t.id === trip.id ? updated : t)) };
      });
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  }

  const stopInfoFor = (placeId: string): StopLookup => {
    const raw = stopRows ? (stopRows[ids.indexOf(placeId)] ?? null) : known.current.get(placeId);
    if (raw === null) return { state: "gone" };
    if (raw) return { state: "ready", info: toInfo(raw, regionId, locale) };
    return !online || !isAuthenticated ? { state: "offline" } : { state: "loading" };
  };
  const pinById = (pinId: string) => trip.pins.find((p) => p.id === pinId);
  const placeIdOf = (stop: Stop): string | undefined =>
    "placeId" in stop.place ? stop.place.placeId : pinById(stop.place.pinId)?.placeId;
  const lookupFor = (stop: Stop): StopLookup => {
    const placeId = placeIdOf(stop);
    return placeId ? stopInfoFor(placeId) : { state: "spot" };
  };

  return (
    <PlaceListLoader regionId={regionId} on={wantPlaces}>
      {(places) => (
        <PlanView
          locale={locale}
          region={region}
          tripId={trip.id}
          start={trip.start}
          plan={tripPlan}
          partyDescribed={party.travellers.length > 0}
          guessed={guessesOf(party, settings)}
          labels={labels}
          travellers={party.travellers.map((t) => ({
            key: t.key,
            label: t.label,
            hasLikes: t.likes.length > 0,
            days: t.days,
          }))}
          pinLabels={Object.fromEntries(trip.pins.map((p) => [p.id, p.label]))}
          pins={trip.pins.map(({ id: pinId, label, day }) => ({ id: pinId, label, day }))}
          lookupFor={lookupFor}
          toolsFor={(stop) => {
            const placeId = placeIdOf(stop);
            const lookup = lookupFor(stop);
            return placeId && lookup.state === "ready" ? (
              <StopTools
                locale={locale}
                regionId={regionId}
                placeId={placeId}
                confirmed={lookup.info.confirmed}
              />
            ) : undefined;
          }}
          busy={busy}
          offline={!online}
          problem={problem}
          places={places}
          onWantPlaces={() => setWantPlaces(true)}
          locate={async () => {
            const here = await readLocation(navigator.geolocation);
            return here.kind === "read" ? { lat: here.lat, lng: here.lng } : null;
          }}
          onRedraw={(slot) => void change([{ op: "redraw", slot }], m.drawAnother, [{ slot }])}
          onSkip={(slot) => void change([{ op: "skip", slot }], m.skipStop, [{ slot }])}
          onDone={(slot) => {
            if (done.includes(slot)) return;
            update((d) => {
              const current = d.trips.find((t) => t.id === trip.id);
              if (!current?.plan) return d;
              const updated = recordChange(
                current,
                { plan: { ...current.plan, done: [...current.plan.done, slot] }, status: "under_way" },
                { at: Date.now(), saidAs: m.doneStop, ops: [], moved: [{ slot, why: "done" }] },
              );
              return { ...d, trips: d.trips.map((t) => (t.id === trip.id ? updated : t)) };
            });
          }}
          onTurn={(who, day) =>
            void change(
              [{ op: "more_for", who, day }],
              format(m.turnGive, { label: labels[who]?.trim() || m.turnSomeone }),
            )
          }
          onAddDay={
            trip.days < 7 && online
              ? () => void makePlan({ ...trip, ...withDays(trip, trip.days + 1) }, party, true)
              : undefined
          }
          onAddPin={(pin) => {
            if (trip.pins.length >= 12) {
              setProblem("failed");
              return;
            }
            const full: Pin = {
              id: crypto.randomUUID(),
              day: pin.day,
              minutes: pin.minutes,
              pin: pin.pin,
              ...(pin.at && { at: pin.at }),
              ...(pin.placeId && { placeId: pin.placeId }),
            };
            newPins.current.set(full.id, pin.label);
            void change([{ op: "add_pin", pin: full }], m.pinSave);
          }}
          onReplan={
            done.length === 0 ? () => void makePlan(trip, party, true) : undefined
          }
        />
      )}
    </PlaceListLoader>
  );
}
