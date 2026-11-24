"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { messagesFor, localePath, type Locale } from "@/lib/i18n";
import { tripMessages } from "@/lib/i18n/messages/trip";
import type { StoredParty, StoredTrip } from "@/lib/trip/storage";
import { PartyStep } from "./party-step";
import { PurposeStep } from "./purpose-step";
import { RouteStep, buttonClass, quietButtonClass } from "./route-step";
import { RulesReadback } from "./rules-readback";
import { TravelStep } from "./travel-step";
import {
  blankParty,
  blankTrip,
  patchParty,
  patchTrip,
  resumable,
  useTrips,
  withDraft,
  type TripPageRegion,
} from "./use-trips";

export const STEPS = ["route", "purpose", "party", "travel", "check"] as const;
export type Step = (typeof STEPS)[number];

export type NewTripViewProps = {
  locale: Locale;
  region: TripPageRegion;
  trip: StoredTrip;
  party: StoredParty;
  step: Step;
  /** What stopped the last "Plan now", if anything. */
  problem?: "needs_route" | "limit";
  canKeep: boolean;
  onStep(step: Step): void;
  onTripChange(patch: Partial<StoredTrip>): void;
  onPartyChange(patch: Partial<StoredParty>): void;
  onPlan(): void;
};

/** Whether this step has an answer yet: the one way on reads "Skip this" until it does. */
function answered(step: Step, trip: StoredTrip, party: StoredParty): boolean {
  switch (step) {
    case "route":
      return trip.start !== "" || trip.end !== "" || trip.startDate !== undefined;
    case "purpose":
      return trip.purpose.trim() !== "";
    case "party":
      return party.travellers.length > 0;
    case "travel":
      return (
        party.limits !== undefined ||
        party.meals !== undefined ||
        party.fullness !== undefined ||
        party.needs.length > 0
      );
    default:
      return true;
  }
}

/**
 * The questions, one step at a time. Every step can be skipped, the steps can be visited in any
 * order, and "Plan now" is on every one. It holds no state of its own: each answer goes straight to
 * the handlers, which save it to the device.
 */
export function NewTripView(props: NewTripViewProps): React.JSX.Element {
  const { locale, region, trip, party, step } = props;
  const m = messagesFor(tripMessages, locale);
  const guesses = region.trip?.guesses;
  const steps = STEPS.filter((s) => s !== "travel" || guesses !== undefined);
  const labels: Record<Step, string> = {
    route: m.stepRoute,
    purpose: m.stepPurpose,
    party: m.stepParty,
    travel: m.stepTravel,
    check: m.stepCheck,
  };
  const index = steps.indexOf(step);
  const previous = index > 0 ? steps[index - 1] : undefined;
  const following = index >= 0 && index < steps.length - 1 ? steps[index + 1] : undefined;
  return (
    <div className="space-y-6" lang={locale}>
      <p className="max-w-prose">{m.skippable}</p>
      {!props.canKeep && (
        <p role="alert" className="font-bold text-beni">
          {m.cantKeep}
        </p>
      )}
      <nav aria-label={m.stepsLabel}>
        <ol className="flex flex-wrap gap-2">
          {steps.map((s) => (
            <li key={s}>
              <button
                type="button"
                aria-current={s === step ? "step" : undefined}
                onClick={() => props.onStep(s)}
                className={
                  s === step
                    ? "min-h-11 rounded-full bg-kon px-4 font-bold text-white"
                    : "min-h-11 rounded-full border border-line bg-white px-4 text-kon hover:bg-kamenozoki"
                }
              >
                {labels[s]}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="max-w-2xl space-y-6">
        {step === "route" && (
          <RouteStep locale={locale} region={region} trip={trip} onChange={props.onTripChange} />
        )}
        {step === "purpose" && (
          <PurposeStep
            locale={locale}
            purpose={trip.purpose}
            onChange={(purpose) => props.onTripChange({ purpose })}
          />
        )}
        {step === "party" && (
          <PartyStep
            locale={locale}
            party={party}
            tripDays={trip.days}
            onChange={props.onPartyChange}
          />
        )}
        {step === "travel" && guesses && (
          <TravelStep
            locale={locale}
            party={party}
            guesses={guesses}
            onChange={props.onPartyChange}
          />
        )}
        {step === "check" && (
          <RulesReadback
            locale={locale}
            party={party}
            onConfirm={props.onPlan}
            onChange={() => props.onStep("party")}
          />
        )}
      </div>
      {props.problem === "needs_route" && (
        <p role="alert" className="font-bold text-beni">
          {m.planNeedsRoute}
        </p>
      )}
      {props.problem === "limit" && (
        <p role="alert" className="font-bold text-beni">
          {m.limitReached}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        {previous && (
          <button type="button" className={quietButtonClass} onClick={() => props.onStep(previous)}>
            {m.back}
          </button>
        )}
        {following && (
          <button
            type="button"
            className={quietButtonClass}
            onClick={() => props.onStep(following)}
          >
            {answered(step, trip, party) ? m.next : m.skip}
          </button>
        )}
        {step !== "check" && (
          <button type="button" className={`${buttonClass} sm:ml-auto`} onClick={props.onPlan}>
            {m.planNow}
          </button>
        )}
      </div>
    </div>
  );
}

/** The questions, wired to the device. A draft that has no plan yet is picked up where it was left. */
export function NewTripContainer({
  locale,
  region,
}: {
  locale: Locale;
  region: TripPageRegion;
}): React.JSX.Element {
  const router = useRouter();
  const { data, update, canKeep } = useTrips();
  const [blank] = useState(() => {
    const partyId = crypto.randomUUID();
    return { trip: blankTrip(crypto.randomUUID(), partyId, region.id), party: blankParty(partyId) };
  });
  const [step, setStep] = useState<Step>("route");
  const [problem, setProblem] = useState<NewTripViewProps["problem"]>();
  const saved = resumable(data);
  const trip = saved ?? blank.trip;
  const party = data.parties.find((p) => p.id === trip.partyId) ?? blank.party;
  const save = (change: (d: typeof data) => typeof data) => {
    try {
      update((current) => change(withDraft(current, trip, party)));
      setProblem(undefined);
    } catch {
      setProblem("limit");
    }
  };
  return (
    <NewTripView
      locale={locale}
      region={region}
      trip={trip}
      party={party}
      step={step}
      problem={problem}
      canKeep={canKeep}
      onStep={setStep}
      onTripChange={(patch) => save((d) => patchTrip(d, trip.id, patch))}
      onPartyChange={(patch) => save((d) => patchParty(d, party.id, patch))}
      onPlan={() => {
        if (trip.start === "" || trip.end === "") {
          setStep("route");
          setProblem("needs_route");
          return;
        }
        router.push(localePath(locale, `/trip/${trip.id}`));
      }}
    />
  );
}
