import { a as PATHOGENS, z as ACTIONS } from "./game-data-CNsZ2MsO.js";

const DOLL_STAGE_MULTIPLIERS = {
  1: 0.25,
  2: 0.72,
  3: 1.15,
  4: 1.55,
};

const DOLL_BASE_RISK_BY_TYPE = {
  fluid: 0.28,
  blood: 0.22,
  mucous: 0.34,
  contact: 0.3,
  skin_hair: 0,
  minor_non_sti: 0.3,
};

const DOLL_IMMUNE_PATHOGENS = new Set(["HIV", "SYPHILIS", "CRABS", "SCABIES"]);

const BAD_CONDOM_CLUE_IDS = new Set([
  "env_expired_condoms",
  "env_unlabeled_counterfeit_condoms_warn",
  "beh_double_condom",
]);

const ALWAYS_BOUNDARY_CONSTRAINTS = new Set([
  "condom_only",
  "outercourse_only",
  "oral_only",
]);

function getForcedExtraAction(playerGender, partnerGender) {
  const pairing = `${playerGender === "male" ? "M" : "F"}_${partnerGender === "male" ? "M" : "F"}`;
  const extraActionId =
    pairing === "M_M" ? "anal_raw" : pairing === "F_F" ? "strapon_raw" : "vaginal_raw";
  return Object.hasOwn(ACTIONS, extraActionId) ? ACTIONS[extraActionId] : null;
}

function hasForcedRoundBoundaryConstraint(clues, playerGender, partnerGender) {
  const forcedAction = getForcedExtraAction(playerGender, partnerGender);
  return clues.some((c) => {
    const constraint = c?.constraint;
    if (!constraint) return false;
    if (ALWAYS_BOUNDARY_CONSTRAINTS.has(constraint)) return true;
    if (constraint === "no_vaginal" && forcedAction?.requiresVaginalPairing) return true;
    if (constraint === "no_anal" && forcedAction?.isAnal) return true;
    return false;
  });
}

export function getLocalized(value, locale) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[locale] || value.zh || value.en || "";
}

export function formatPercent(prob) {
  if (!Number.isFinite(prob) || prob <= 0) return "0%";
  const pct = prob * 100;
  if (pct < 1) return `${pct.toFixed(1)}%`;
  if (pct < 10 && Math.abs(pct - Math.round(pct)) >= 0.05) {
    return `${pct.toFixed(1)}%`;
  }
  return `${Math.round(pct)}%`;
}

function combineProbabilities(pathogens) {
  if (pathogens.length === 0) return 0;
  const safeProd = pathogens.reduce((acc, item) => acc * (1 - item.prob), 1);
  return Math.min(1, Math.max(0, 1 - safeProd));
}

function sortPathogens(pathogens) {
  return [...pathogens].sort((a, b) => {
    if (b.prob !== a.prob) return b.prob - a.prob;
    return Number(a.isMinor) - Number(b.isMinor);
  });
}

function buildLabel(level, combinedProb, specialType, isZh) {
  const pct = formatPercent(combinedProb);
  if (level === "safe") {
    return isZh ? "安全 · 无传染风险 (0%)" : "Safe · 0% Risk";
  }
  if (level === "minor") {
    return isZh ? `菌群虚惊 · ${pct}` : `Flora Scare · ${pct}`;
  }
  if (level === "special") {
    if (specialType === "hell_succubus") {
      return isZh
        ? "特殊机制 · 0% 经典STI（深渊多轮）"
        : "Abyssal Hazard · 0% Classic STI";
    }
    if (specialType === "christmas_visitor") {
      return isZh
        ? "圣诞彩蛋 · 0% 经典STI"
        : "Holiday Visitor · 0% Classic STI";
    }
    if (combinedProb > 0) {
      return isZh ? `特殊隐患 · 感染风险 ${pct}` : `Special Hazard · ${pct} Risk`;
    }
    if (specialType === "rented_doll") {
      return isZh ? "特殊隐患 · 未消杀仿生机" : "Special Hazard · Unsanitized Unit";
    }
    return isZh ? "特殊隐患 · 存在升级风险" : "Special Hazard · Escalation Risk";
  }
  return isZh ? `感染风险 ${pct}` : `Infection Risk ${pct}`;
}

/**
 * Mirrors `Ti(playerGender, partnerGender, action)` from the game engine.
 */
export function getPairingMultiplier(playerGender, partnerGender, action) {
  if (!action) return 1;
  if (playerGender === "female" && partnerGender === "male") {
    return action.isPenetrative || action.isOral ? 1.2 : 1;
  }
  if (playerGender === "male" && partnerGender === "female") {
    return action.isPenetrative ? 0.85 : 1;
  }
  if (
    playerGender === "female" &&
    partnerGender === "female" &&
    (action.isOral || action.id === "toys")
  ) {
    return 0.9;
  }
  return 1;
}

function createSafeResult(isZh) {
  return {
    level: "safe",
    maxProb: 0,
    combinedProb: 0,
    pathogens: [],
    specialNotes: [],
    label: buildLabel("safe", 0, null, isZh),
  };
}

function summarizePathogens(diseases, isZh, calcProb) {
  const pathogens = [];
  for (const id of diseases) {
    if (typeof id !== "string" || !Object.hasOwn(PATHOGENS, id)) continue;
    const info = PATHOGENS[id];
    const prob = calcProb(id, info);
    if (prob > 0) {
      pathogens.push({
        id,
        name: getLocalized(info.name, isZh ? "zh" : "en") || id,
        prob,
        isMinor: Boolean(info.isMinorNonSti),
      });
    }
  }

  const sorted = sortPathogens(pathogens);
  const maxProb = sorted.reduce((m, item) => Math.max(m, item.prob), 0);
  const combinedProb = combineProbabilities(sorted);
  const allMinor = sorted.length > 0 && sorted.every((item) => item.isMinor);

  return { pathogens: sorted, maxProb, combinedProb, allMinor };
}

function classifyRiskLevel({
  pathogenCount,
  allMinor,
  maxProb,
  combinedProb,
  hasSpecialHazard,
}) {
  if (pathogenCount === 0) {
    return hasSpecialHazard ? "special" : "safe";
  }
  if (allMinor) {
    return hasSpecialHazard ? "special" : "minor";
  }
  if (combinedProb >= 0.3 || maxProb >= 0.25) {
    return "danger";
  }
  if (hasSpecialHazard) {
    return "special";
  }
  return "warn";
}

function collectSpecialNotes({
  action,
  clues,
  playerGender,
  partnerGender,
  resolvedSpecialType,
  isStoneButchCondom,
  hasRealPartnerSti,
  isZh,
}) {
  const specialNotes = [];
  const isBioEscalationHazard =
    resolvedSpecialType === "biohazard_host" && !action.isRaw;
  if (isBioEscalationHazard) {
    specialNotes.push(
      isZh
        ? "☣️ 生化母体：18% 概率中途撕套/失控升级（体液≥38% · 血液≥34% · 黏膜≥45% · 接触≥48%）"
        : "☣️ Biohazard Spreader: 18% mid-act escalation/stealthing risk (fluid ≥38% · blood ≥34% · mucous ≥45% · contact ≥48%)"
    );
  }

  const hasBoundaryConstraint = hasForcedRoundBoundaryConstraint(
    clues,
    playerGender,
    partnerGender
  );
  const isSexAddictHazard =
    resolvedSpecialType === "sex_addict" && action.riskTier !== "minimal";
  const isEnergeticPuppyHazard =
    resolvedSpecialType === "energetic_puppy" &&
    action.riskTier !== "minimal" &&
    !hasBoundaryConstraint;
  if (isSexAddictHazard) {
    specialNotes.push(
      isZh
        ? "🔥 狂热性瘾者：有高概率强制加赛 1–3 轮并直接按无套侵入结算"
        : "🔥 Insatiable Sex Addict: high chance of 1–3 forced extra raw rounds"
    );
  } else if (isEnergeticPuppyHazard) {
    specialNotes.push(
      isZh
        ? "🐶 体力怪年下：45% 概率强制加赛 1 轮并按无套侵入结算"
        : "🐶 Boundless-Stamina Puppy: 45% chance of 1 forced extra raw round"
    );
  }

  if (isStoneButchCondom) {
    specialNotes.push(
      isZh
        ? "🧥 铁T防线：戴套动作首轮传染风险 ×0.65"
        : "🧥 Stone-Top Defense: ×0.65 condom-round transmission multiplier"
    );
  }

  const isPenetrativeCondom = Boolean(
    action.usesCondom && action.isPenetrative && !action.isOral
  );
  const hasBadCondomClue = clues.some((c) => BAD_CONDOM_CLUE_IDS.has(c?.id));
  if (isPenetrativeCondom && hasBadCondomClue) {
    specialNotes.push(
      isZh
        ? "⚠️ 劣质/过期/双层套隐患：18% 破套概率（体液≥35% · 血液≥30% · 黏膜≥42%）"
        : "⚠️ Compromised Condom Clue: 18% breakage risk (fluid ≥35% · blood ≥30% · mucous ≥42%)"
    );
  } else if (isPenetrativeCondom && hasRealPartnerSti && !isBioEscalationHazard) {
    specialNotes.push(
      isZh
        ? "🎈 常规 4% 破套兜底风险（破套时体液/黏膜按无套兜底）"
        : "🎈 Baseline 4% condom breakage chance (spikes fluid/mucous risk on tear)"
    );
  }

  return {
    specialNotes,
    hasSpecialHazard:
      isBioEscalationHazard || isSexAddictHazard || isEnergeticPuppyHazard,
  };
}

function evaluateRentedDollRisk(partner, locale) {
  const isZh = locale !== "en";
  const diseases = Array.isArray(partner.diseases)
    ? Array.from(new Set(partner.diseases))
    : [];
  const isSanitized =
    partner.dollSanitized === true ||
    (partner.dollSanitized !== false && diseases.length === 0);

  if (isSanitized) {
    return createSafeResult(isZh);
  }

  const rawStage = Number.isInteger(partner.rentedDollMaxStage)
    ? partner.rentedDollMaxStage
    : 4;
  const stage = Math.min(4, Math.max(1, rawStage));
  const stageMult = Object.hasOwn(DOLL_STAGE_MULTIPLIERS, stage)
    ? DOLL_STAGE_MULTIPLIERS[stage]
    : 1.55;

  const { pathogens, maxProb, combinedProb, allMinor } = summarizePathogens(
    diseases,
    isZh,
    (id, info) => {
      if (DOLL_IMMUNE_PATHOGENS.has(id)) return 0;
      const base =
        typeof info.riskType === "string" &&
        Object.hasOwn(DOLL_BASE_RISK_BY_TYPE, info.riskType)
          ? DOLL_BASE_RISK_BY_TYPE[info.riskType]
          : 0;
      return base > 0 ? Math.min(0.95, Math.max(0, base * stageMult)) : 0;
    }
  );

  const specialNotes = [
    isZh
      ? `🤖 未消杀仿生机（按 Stage ${stage} ×${stageMult} 评估；已排除免疫的 HIV/梅毒/阴虱/疥疮，阶段1~4倍率为 0.25~1.55）`
      : `🤖 Unsanitized Android (Stage ${stage} ×${stageMult}; immune to HIV/Syphilis/Crabs/Scabies; stages 1–4 scale 0.25×–1.55×)`,
  ];

  const level =
    pathogens.length === 0
      ? "special"
      : classifyRiskLevel({
          pathogenCount: pathogens.length,
          allMinor,
          maxProb,
          combinedProb,
          hasSpecialHazard: false,
        });

  return {
    level,
    maxProb,
    combinedProb,
    pathogens,
    specialNotes,
    label: buildLabel(level, combinedProb, "rented_doll", isZh),
  };
}

/**
 * Pure read-only risk evaluation mirroring `ea()` in `game-data-7ekVHjFI.js`.
 */
export function evaluateActionRisk(options = {}) {
  if (!options || typeof options !== "object") {
    return createSafeResult(true);
  }

  const {
    actionId,
    partner,
    playerGender = "male",
    locale = "zh",
    specialType = null,
  } = options;

  const isZh = locale !== "en";
  const action =
    typeof actionId === "string" && Object.hasOwn(ACTIONS, actionId)
      ? ACTIONS[actionId]
      : null;

  if (!action || !partner || typeof partner !== "object") {
    return createSafeResult(isZh);
  }

  const resolvedSpecialType = partner?.specialType || specialType || null;

  if (resolvedSpecialType === "hell_succubus") {
    return {
      level: "special",
      maxProb: 0,
      combinedProb: 0,
      pathogens: [],
      specialNotes: [
        isZh
          ? "😈 地狱魅魔：0% 经典 STI 感染风险，但将强制进入 7 轮深渊榨取并锁定床架"
          : "😈 Abyssal Succubus: 0% classic STI risk, but forces 7 abyssal rounds and bed-bind lock",
      ],
      label: buildLabel("special", 0, "hell_succubus", isZh),
    };
  }

  if (resolvedSpecialType === "christmas_visitor") {
    return {
      level: "special",
      maxProb: 0,
      combinedProb: 0,
      pathogens: [],
      specialNotes: [
        isZh
          ? "🎄 圣诞使者：0% 经典 STI 风险（雪夜谜语彩蛋互动，可开礼盒/解锁贞操锁）"
          : "🎄 Holiday Visitor: 0% classic STI risk (festive riddle encounter with gift boxes)",
      ],
      label: buildLabel("special", 0, "christmas_visitor", isZh),
    };
  }

  if (resolvedSpecialType === "rented_doll") {
    return evaluateRentedDollRisk(partner, locale);
  }

  const diseases = Array.isArray(partner.diseases)
    ? Array.from(new Set(partner.diseases))
    : [];
  const clues = Array.isArray(partner.clues) ? partner.clues : [];
  const pairingMult = getPairingMultiplier(playerGender, partner.gender, action);
  const isStoneButchCondom =
    resolvedSpecialType === "stone_butch" && Boolean(action.usesCondom);
  const stoneButchFactor = isStoneButchCondom ? 0.65 : 1;

  const { pathogens, maxProb, combinedProb, allMinor } = summarizePathogens(
    diseases,
    isZh,
    (_id, info) => {
      const base =
        typeof info.riskType === "string" &&
        action.baseRiskByType &&
        Object.hasOwn(action.baseRiskByType, info.riskType)
          ? action.baseRiskByType[info.riskType]
          : 0;
      return base > 0
        ? Math.min(0.98, Math.max(0, base * pairingMult * stoneButchFactor))
        : 0;
    }
  );

  const hasRealPartnerSti = diseases.some((id) => {
    const info =
      typeof id === "string" && Object.hasOwn(PATHOGENS, id)
        ? PATHOGENS[id]
        : null;
    return info && !info.isMinorNonSti;
  });

  const { specialNotes, hasSpecialHazard } = collectSpecialNotes({
    action,
    clues,
    playerGender,
    partnerGender: partner.gender,
    resolvedSpecialType,
    isStoneButchCondom,
    hasRealPartnerSti,
    isZh,
  });

  const level = classifyRiskLevel({
    pathogenCount: pathogens.length,
    allMinor,
    maxProb,
    combinedProb,
    hasSpecialHazard,
  });

  return {
    level,
    maxProb,
    combinedProb,
    pathogens,
    specialNotes,
    label: buildLabel(level, combinedProb, resolvedSpecialType, isZh),
  };
}
