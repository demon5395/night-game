export const TRAINER_ITEM_KEYS = Object.freeze([
  "testkit",
  "lights",
  "coldShower",
  "pep",
]);

export const TRAINER_REFILL_FLOOR = 5;

export const TRAINER_SUPPLY_DEFAULTS = Object.freeze({
  condom: 10,
  testkit: 5,
  pep: 5,
  prep: 3,
  sildenafil: 3,
  underground_sedative: 3,
  pregnancy_test: 3,
});

/**
 * Clamp a meter value (urge / anxiety) to an integer within [0, 100].
 * Non-finite or non-numeric inputs safely fall back to the existing value.
 */
export function clampMeter(value, fallback) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Clamp an item quantity to a non-negative integer.
 */
export function clampItemCount(value, fallback = 0) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.round(value));
}

function buildNextItems(currentItems, itemsDelta, refillItems) {
  const hasDelta = itemsDelta !== null && typeof itemsDelta === "object";
  if (!hasDelta && refillItems !== true) {
    return currentItems;
  }

  const base = currentItems && typeof currentItems === "object" ? currentItems : {};
  const next = { ...base };
  let changed = false;

  for (const key of TRAINER_ITEM_KEYS) {
    const startCount = clampItemCount(base[key], 0);
    let count = startCount;

    if (hasDelta && Object.hasOwn(itemsDelta, key)) {
      const delta = itemsDelta[key];
      if (typeof delta === "number" && Number.isFinite(delta)) {
        count = Math.max(0, count + Math.round(delta));
      }
    }

    if (refillItems === true) {
      count = Math.max(count, TRAINER_REFILL_FLOOR);
    }

    next[key] = count;
    if (count !== base[key]) {
      changed = true;
    }
  }

  return changed ? next : currentItems;
}

const DEMON_LOCK_KEYS = [
  "demonShowerBroken",
  "demonLightsBroken",
  "demonPepBroken",
];

function buildUnlockedPartner(partner) {
  if (!partner || typeof partner !== "object") {
    return partner;
  }
  const next = {
    ...partner,
    demonBoundToBed: false,
  };
  for (const key of DEMON_LOCK_KEYS) {
    if (Object.hasOwn(partner, key)) {
      next[key] = false;
    }
  }
  return next;
}

function buildUnlockedRunEffect(runEffect) {
  if (!runEffect || typeof runEffect !== "object") {
    return runEffect;
  }
  return {
    ...runEffect,
    lockClinic: false,
    lockTools: false,
  };
}

function buildNextSupplies(currentSupplies, suppliesDelta, refillSupplies, nextItems) {
  if (!currentSupplies || typeof currentSupplies !== "object") {
    return currentSupplies;
  }

  const hasDelta = suppliesDelta !== null && typeof suppliesDelta === "object";
  const next = { ...currentSupplies };
  let changed = false;

  if (nextItems && typeof nextItems === "object") {
    for (const mirrorKey of ["testkit", "pep"]) {
      if (typeof nextItems[mirrorKey] === "number" && next[mirrorKey] !== nextItems[mirrorKey]) {
        next[mirrorKey] = nextItems[mirrorKey];
        changed = true;
      }
    }
  }

  if (hasDelta) {
    for (const [key, delta] of Object.entries(suppliesDelta)) {
      if (!Object.hasOwn(suppliesDelta, key)) continue;
      if (typeof delta !== "number" || !Number.isFinite(delta)) continue;
      const startCount = clampItemCount(next[key], 0);
      const updated = Math.max(0, startCount + Math.round(delta));
      if (updated !== next[key]) {
        next[key] = updated;
        changed = true;
      }
    }
  }

  if (refillSupplies === true) {
    for (const [key, floor] of Object.entries(TRAINER_SUPPLY_DEFAULTS)) {
      const startCount = clampItemCount(next[key], 0);
      const updated = Math.max(startCount, floor);
      if (updated !== next[key]) {
        next[key] = updated;
        changed = true;
      }
    }
  }

  return changed ? next : currentSupplies;
}

/**
 * Immutably apply a trainer patch to the game state.
 */
export function applyTrainerPatch(state, patch) {
  if (!state || typeof state !== "object" || !patch || typeof patch !== "object") {
    return state;
  }

  const nextUrge = clampMeter(patch.urge, state.urge);
  const nextAnxiety = clampMeter(patch.anxiety, state.anxiety);
  const nextItems = buildNextItems(state.items, patch.itemsDelta, patch.refillItems);

  const nextState = {
    ...state,
    urge: nextUrge,
    anxiety: nextAnxiety,
    items: nextItems,
  };

  if (Object.hasOwn(patch, "stamina") && typeof state.stamina === "number") {
    nextState.stamina = clampMeter(patch.stamina, state.stamina);
  }

  if (typeof patch.cashDelta === "number" && Number.isFinite(patch.cashDelta)) {
    const startCash = clampItemCount(state.cash, 0);
    nextState.cash = Math.max(0, startCash + Math.round(patch.cashDelta));
  }

  if (state.supplies && typeof state.supplies === "object") {
    nextState.supplies = buildNextSupplies(
      state.supplies,
      patch.suppliesDelta,
      patch.refillSupplies,
      nextItems
    );
  }

  if (patch.clearInfections === true) {
    nextState.activeInfections = [];
    nextState.lastRiskyDayOffset = null;
    nextState.lastHivExposureDay = null;
    nextState.pepUsedForExposureDay = null;
  }

  if (patch.unlockAll === true) {
    nextState.currentPartner = buildUnlockedPartner(state.currentPartner);
    nextState.activeRunEffect = buildUnlockedRunEffect(state.activeRunEffect);
    if (Object.hasOwn(state, "chastityLockDaysLeft") || (state.chastityLockDaysLeft ?? 0) > 0) {
      nextState.chastityLockDaysLeft = 0;
      nextState.chastityLockLabel = null;
    }
  }

  return nextState;
}
