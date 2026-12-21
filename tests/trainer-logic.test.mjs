import test from "node:test";
import assert from "node:assert/strict";
import { applyTrainerPatch } from "../assets/trainer-logic.js";

function makeSampleState(overrides = {}) {
  return {
    urge: 45,
    anxiety: 30,
    items: {
      testkit: 2,
      lights: 1,
      coldShower: 0,
      pep: 6,
    },
    activeInfections: [
      { syndromeId: "HIV", exposedDay: 3, pepBlocked: false, symptomShown: false },
      { syndromeId: "GONORRHEA", exposedDay: 5, pepBlocked: false, symptomShown: true },
    ],
    lastRiskyDayOffset: 5,
    lastHivExposureDay: 3,
    pepUsedForExposureDay: 3,
    currentPartner: {
      id: "partner-1",
      name: "Luna",
      demonBoundToBed: true,
      demonLightsBroken: true,
      demonShowerBroken: true,
      demonPepBroken: true,
    },
    activeRunEffect: {
      kind: "festival_frenzy",
      nightsLeft: 2,
      lockClinic: true,
      lockTools: true,
    },
    ...overrides,
  };
}

test("clamps urge and anxiety to integer [0, 100] and safely ignores invalid values or null patch", () => {
  const state = makeSampleState();

  const clamped = applyTrainerPatch(state, { urge: 142.7, anxiety: -12.4 });
  assert.equal(clamped.urge, 100);
  assert.equal(clamped.anxiety, 0);

  const rounded = applyTrainerPatch(state, { urge: 33.6, anxiety: 0 });
  assert.equal(rounded.urge, 34);
  assert.equal(rounded.anxiety, 0);

  const ignored = applyTrainerPatch(state, {
    urge: Number.NaN,
    anxiety: Number.POSITIVE_INFINITY,
  });
  assert.equal(ignored.urge, 45);
  assert.equal(ignored.anxiety, 30);

  const ignoredNonNumber = applyTrainerPatch(state, {
    urge: "99",
    anxiety: null,
  });
  assert.equal(ignoredNonNumber.urge, 45);
  assert.equal(ignoredNonNumber.anxiety, 30);

  const ignoredNegInf = applyTrainerPatch(state, {
    urge: Number.NEGATIVE_INFINITY,
    anxiety: undefined,
  });
  assert.equal(ignoredNegInf.urge, 45);
  assert.equal(ignoredNegInf.anxiety, 30);

  assert.equal(applyTrainerPatch(state, null), state);
  assert.equal(applyTrainerPatch(state, undefined), state);
});

test("itemsDelta adjusts the 4 items with a floor of 0 and guards against NaN and prototype keys", () => {
  const state = makeSampleState();

  const deltaPayload = Object.create({ testkit: 99, polluted: 100 });
  deltaPayload.testkit = 1;
  deltaPayload.lights = -5;
  deltaPayload.coldShower = Number.NaN;
  deltaPayload.pep = -2;
  deltaPayload.toString = 10;
  deltaPayload.constructor = 10;

  const next = applyTrainerPatch(state, { itemsDelta: deltaPayload });
  assert.deepEqual(next.items, {
    testkit: 3,
    lights: 0,
    coldShower: 0,
    pep: 4,
  });
  assert.equal(Object.hasOwn(next.items, "polluted"), false);
  assert.equal(Object.hasOwn(next.items, "toString"), false);
  assert.equal(Object.hasOwn(next.items, "constructor"), false);

  const withInheritedOnly = applyTrainerPatch(state, {
    itemsDelta: Object.create({ testkit: 10 }),
  });
  assert.deepEqual(withInheritedOnly.items, state.items);
});

test("refillItems tops each of the 4 items up to at least 5 without reducing larger counts", () => {
  const state = makeSampleState({
    items: {
      testkit: 0,
      lights: 2,
      coldShower: 5,
      pep: 8,
    },
  });

  const next = applyTrainerPatch(state, { refillItems: true });
  assert.deepEqual(next.items, {
    testkit: 5,
    lights: 5,
    coldShower: 5,
    pep: 8,
  });

  const alreadyFull = makeSampleState({
    items: {
      testkit: 5,
      lights: 6,
      coldShower: 5,
      pep: 8,
    },
  });
  const unchanged = applyTrainerPatch(alreadyFull, { refillItems: true });
  assert.equal(unchanged.items, alreadyFull.items);
});

test("clearInfections empties activeInfections and resets exposure day offsets to null", () => {
  const state = makeSampleState();

  const next = applyTrainerPatch(state, { clearInfections: true });
  assert.deepEqual(next.activeInfections, []);
  assert.equal(next.lastRiskyDayOffset, null);
  assert.equal(next.lastHivExposureDay, null);
  assert.equal(next.pepUsedForExposureDay, null);
  // Does not touch demonBoundToBed when unlockAll is not set
  assert.equal(next.currentPartner.demonBoundToBed, true);
});

test("unlockAll clears demonBoundToBed and activeRunEffect lock flags, handling null partner safely", () => {
  const state = makeSampleState();

  const unlocked = applyTrainerPatch(state, { unlockAll: true });
  assert.equal(unlocked.currentPartner.demonBoundToBed, false);
  assert.equal(unlocked.currentPartner.demonLightsBroken, false);
  assert.equal(unlocked.currentPartner.demonShowerBroken, false);
  assert.equal(unlocked.currentPartner.demonPepBroken, false);
  assert.equal(unlocked.activeRunEffect.lockClinic, false);
  assert.equal(unlocked.activeRunEffect.lockTools, false);
  assert.equal(unlocked.activeRunEffect.kind, "festival_frenzy");
  assert.equal(unlocked.activeInfections.length, 2);

  const nullPartnerState = makeSampleState({
    currentPartner: null,
    activeRunEffect: null,
  });
  const unlockedNull = applyTrainerPatch(nullPartnerState, {
    unlockAll: true,
    clearInfections: true,
  });
  assert.equal(unlockedNull.currentPartner, null);
  assert.equal(unlockedNull.activeRunEffect, null);
  assert.deepEqual(unlockedNull.activeInfections, []);
});

test("applyTrainerPatch performs immutable updates without mutating input state", () => {
  const state = makeSampleState();
  const snapshot = structuredClone(state);

  const next = applyTrainerPatch(state, {
    urge: 0,
    anxiety: 10,
    itemsDelta: { testkit: 1 },
    refillItems: true,
    clearInfections: true,
    unlockAll: true,
  });

  assert.notEqual(next, state);
  assert.notEqual(next.items, state.items);
  assert.notEqual(next.activeInfections, state.activeInfections);
  assert.notEqual(next.currentPartner, state.currentPartner);
  assert.notEqual(next.activeRunEffect, state.activeRunEffect);
  assert.deepEqual(state, snapshot);
});

test("V3 stamina, cashDelta, supplies sync, and chastity lock unlock work cleanly", () => {
  const v3State = makeSampleState({
    stamina: 20,
    cash: 150,
    chastityLockDaysLeft: 7,
    chastityLockLabel: "7-day lock",
    items: { testkit: 1, lights: 1, coldShower: 1, pep: 0 },
    supplies: { condom: 1, testkit: 1, pep: 0, prep: 0, sildenafil: 0, underground_sedative: 0, pregnancy_test: 0 },
  });

  const next = applyTrainerPatch(v3State, {
    stamina: 100,
    cashDelta: 1000,
    refillItems: true,
    refillSupplies: true,
    unlockAll: true,
  });

  assert.equal(next.stamina, 100);
  assert.equal(next.cash, 1150);
  assert.equal(next.chastityLockDaysLeft, 0);
  assert.equal(next.chastityLockLabel, null);
  assert.equal(next.items.testkit, 5);
  assert.equal(next.supplies.testkit, 5);
  assert.equal(next.supplies.condom, 10);
  assert.equal(next.supplies.prep, 3);
});
