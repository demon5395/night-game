import test from "node:test";
import assert from "node:assert/strict";
import { getPairingMultiplier, evaluateActionRisk } from "../assets/risk-radar.js";
import { z as ACTIONS } from "../assets/game-data-CNsZ2MsO.js";

test("getPairingMultiplier matches game engine Ti rules", () => {
  assert.equal(getPairingMultiplier("female", "male", ACTIONS.vaginal_raw), 1.2);
  assert.equal(getPairingMultiplier("female", "male", ACTIONS.blowjob_raw), 1.2);
  assert.equal(getPairingMultiplier("female", "male", ACTIONS.outercourse), 1);

  assert.equal(getPairingMultiplier("male", "female", ACTIONS.vaginal_raw), 0.85);
  assert.equal(getPairingMultiplier("male", "female", ACTIONS.cunnilingus_raw), 1);

  assert.equal(getPairingMultiplier("female", "female", ACTIONS.cunnilingus_raw), 0.9);
  assert.equal(getPairingMultiplier("female", "female", ACTIONS.toys), 0.9);
  assert.equal(getPairingMultiplier("female", "female", ACTIONS.outercourse), 1);

  assert.equal(getPairingMultiplier("male", "male", ACTIONS.anal_raw), 1);
});

test("clean partner evaluates as safe with 0% risk in zh and en", () => {
  const cleanPartner = {
    id: "p_clean",
    gender: "female",
    diseases: [],
    clues: [],
  };

  const zhResult = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: cleanPartner,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(zhResult.level, "safe");
  assert.equal(zhResult.maxProb, 0);
  assert.equal(zhResult.combinedProb, 0);
  assert.deepEqual(zhResult.pathogens, []);
  assert.deepEqual(zhResult.specialNotes, []);
  assert.match(zhResult.label, /安全|0%/);

  const enResult = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: cleanPartner,
    playerGender: "male",
    locale: "en",
  });
  assert.equal(enResult.level, "safe");
  assert.match(enResult.label, /Safe|0%/i);
});

test("HIV + GONORRHEA partner differentiates outercourse vs vaginal_raw and M_F vs F_M multipliers", () => {
  const partnerFemale = {
    id: "p_sti_f",
    gender: "female",
    diseases: ["HIV", "GONORRHEA"],
    clues: [],
  };
  const partnerMale = {
    id: "p_sti_m",
    gender: "male",
    diseases: ["HIV", "GONORRHEA"],
    clues: [],
  };

  const outercourse = evaluateActionRisk({
    actionId: "outercourse",
    partner: partnerFemale,
    playerGender: "male",
    locale: "zh",
  });
  // outercourse: fluid=0, mucous=0.02, pairingMult=1
  assert.equal(outercourse.pathogens.length, 1);
  assert.equal(outercourse.pathogens[0].id, "GONORRHEA");
  assert.ok(Math.abs(outercourse.pathogens[0].prob - 0.02) < 1e-9);
  assert.ok(Math.abs(outercourse.maxProb - 0.02) < 1e-9);
  assert.ok(Math.abs(outercourse.combinedProb - 0.02) < 1e-9);
  assert.equal(outercourse.level, "warn");

  const rawMF = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: partnerFemale,
    playerGender: "male",
    locale: "zh",
  });
  const hivMF = 0.64 * 0.85;
  const gonMF = 0.74 * 0.85;
  const combinedMF = 1 - (1 - hivMF) * (1 - gonMF);
  assert.equal(rawMF.level, "danger");
  assert.equal(rawMF.pathogens.length, 2);
  assert.ok(Math.abs(rawMF.maxProb - gonMF) < 1e-9);
  assert.ok(Math.abs(rawMF.combinedProb - combinedMF) < 1e-9);

  const rawFM = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: partnerMale,
    playerGender: "female",
    locale: "en",
  });
  const hivFM = 0.64 * 1.2;
  const gonFM = 0.74 * 1.2;
  const combinedFM = 1 - (1 - hivFM) * (1 - gonFM);
  assert.equal(rawFM.level, "danger");
  assert.ok(Math.abs(rawFM.maxProb - gonFM) < 1e-9);
  assert.ok(Math.abs(rawFM.combinedProb - combinedFM) < 1e-9);
});

test("stone_butch applies 0.65x risk multiplier on condom actions", () => {
  const stoneButch = {
    id: "p_stone",
    gender: "female",
    specialType: "stone_butch",
    diseases: ["GONORRHEA"],
    clues: [],
  };

  // strapon_condom: valid F_F pairing, usesCondom: true, isPenetrative: true, mucous: 0.05
  // F_F pairing multiplier for strapon_condom: 1; stone_butch condom factor: 0.65
  const res = evaluateActionRisk({
    actionId: "strapon_condom",
    partner: stoneButch,
    playerGender: "female",
    locale: "zh",
  });
  const expected = 0.05 * 1 * 0.65;
  assert.equal(res.pathogens.length, 1);
  assert.ok(Math.abs(res.pathogens[0].prob - expected) < 1e-9);
  assert.ok(res.specialNotes.some((n) => /0\.65/.test(n)));
});

test("biohazard_host with condom action flags special escalation warning even when condom risk is low", () => {
  const bioPartner = {
    id: "p_bio",
    gender: "female",
    specialType: "biohazard_host",
    diseases: ["HIV", "GONORRHEA"],
    clues: [],
  };

  const condomRes = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: bioPartner,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(condomRes.level, "special");
  assert.ok(condomRes.specialNotes.length > 0);
  assert.ok(condomRes.specialNotes.some((note) => /18%|撕套|失控|升级/.test(note)));

  const bioOuterHivOnly = evaluateActionRisk({
    actionId: "outercourse",
    partner: { ...bioPartner, diseases: ["HIV"] },
    playerGender: "male",
    locale: "en",
  });
  assert.equal(bioOuterHivOnly.level, "special");
  assert.equal(bioOuterHivOnly.maxProb, 0);
  assert.ok(bioOuterHivOnly.specialNotes.some((note) => /18%|escalat|stealth/i.test(note)));
});

test("biohazard_host with combinedProb >= 0.3 and maxProb < 0.25 evaluates as danger", () => {
  // Three contact-type STIs on vaginal_condom (contact base 0.16 * 0.85 = 0.136 < 0.25)
  // combinedProb = 1 - (1 - 0.136)^3 ≈ 0.355 >= 0.3 -> must be "danger", not downgraded to "special"
  const bioMultiContact = {
    id: "p_bio_multi_contact",
    gender: "female",
    specialType: "biohazard_host",
    diseases: ["SYPHILIS", "HERPES_HSV2", "HPV"],
    clues: [],
  };

  const res = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: bioMultiContact,
    playerGender: "male",
    locale: "zh",
  });
  const singleProb = 0.16 * 0.85;
  const expectedCombined = 1 - Math.pow(1 - singleProb, 3);
  assert.equal(res.level, "danger");
  assert.ok(res.maxProb < 0.25);
  assert.ok(res.combinedProb >= 0.3);
  assert.ok(Math.abs(res.maxProb - singleProb) < 1e-9);
  assert.ok(Math.abs(res.combinedProb - expectedCombined) < 1e-9);
  assert.ok(res.specialNotes.some((note) => /18%/.test(note)));
});

test("rented_doll handles sanitized vs unsanitized states and immune pathogen exclusions", () => {
  const sanitizedDoll = {
    id: "p_doll_clean",
    gender: "female",
    specialType: "rented_doll",
    dollSanitized: true,
    diseases: [],
    clues: [],
  };
  const cleanRes = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: sanitizedDoll,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(cleanRes.level, "safe");
  assert.equal(cleanRes.maxProb, 0);
  assert.equal(cleanRes.combinedProb, 0);
  assert.deepEqual(cleanRes.pathogens, []);

  const dirtyDoll = {
    id: "p_doll_dirty",
    gender: "female",
    specialType: "rented_doll",
    dollSanitized: false,
    // HIV, SYPHILIS, CRABS, SCABIES must be excluded by Android immunity; GONORRHEA remains
    diseases: ["HIV", "SYPHILIS", "CRABS", "SCABIES", "GONORRHEA"],
    clues: [],
  };
  const dirtyStage4 = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: dirtyDoll,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(dirtyStage4.pathogens.length, 1);
  assert.equal(dirtyStage4.pathogens[0].id, "GONORRHEA");
  // Stage 4 riskMultiplier = 1.55, doll mucous base = 0.34 => 0.34 * 1.55 = 0.527
  assert.ok(Math.abs(dirtyStage4.pathogens[0].prob - 0.34 * 1.55) < 1e-9);
  assert.equal(dirtyStage4.level, "danger");
  assert.ok(dirtyStage4.specialNotes.length > 0);

  const dirtyStage1 = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: { ...dirtyDoll, rentedDollMaxStage: 1 },
    playerGender: "male",
    locale: "en",
  });
  assert.ok(Math.abs(dirtyStage1.pathogens[0].prob - 0.34 * 0.25) < 1e-9);
  assert.equal(dirtyStage1.level, "warn");

  const dirtyZeroStiZh = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: { ...dirtyDoll, diseases: ["HIV"] },
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(dirtyZeroStiZh.level, "special");
  assert.equal(dirtyZeroStiZh.combinedProb, 0);
  assert.equal(dirtyZeroStiZh.label, "特殊隐患 · 未消杀仿生机");

  const dirtyZeroStiEn = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: { ...dirtyDoll, diseases: [] },
    playerGender: "male",
    locale: "en",
  });
  assert.equal(dirtyZeroStiEn.level, "special");
  assert.equal(dirtyZeroStiEn.combinedProb, 0);
  assert.equal(dirtyZeroStiEn.label, "Special Hazard · Unsanitized Unit");
});

test("rented_doll clamps out-of-range rentedDollMaxStage and falls back to stage 4 for non-integers", () => {
  const baseDirtyDoll = {
    id: "p_doll_stage_bounds",
    gender: "female",
    specialType: "rented_doll",
    dollSanitized: false,
    diseases: ["GONORRHEA"],
    clues: [],
  };

  const stage0 = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: { ...baseDirtyDoll, rentedDollMaxStage: 0 },
    playerGender: "male",
    locale: "zh",
  });
  assert.ok(Math.abs(stage0.pathogens[0].prob - 0.34 * 0.25) < 1e-9);
  assert.equal(stage0.level, "warn");
  assert.match(stage0.specialNotes[0], /Stage 1/);

  const stage5 = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: { ...baseDirtyDoll, rentedDollMaxStage: 5 },
    playerGender: "male",
    locale: "zh",
  });
  assert.ok(Math.abs(stage5.pathogens[0].prob - 0.34 * 1.55) < 1e-9);
  assert.equal(stage5.level, "danger");
  assert.match(stage5.specialNotes[0], /Stage 4/);

  for (const nonIntStage of ["2", Number.NaN]) {
    const fallback = evaluateActionRisk({
      actionId: "rented_doll_protocol",
      partner: { ...baseDirtyDoll, rentedDollMaxStage: nonIntStage },
      playerGender: "male",
      locale: "en",
    });
    assert.ok(Math.abs(fallback.pathogens[0].prob - 0.34 * 1.55) < 1e-9);
    assert.equal(fallback.level, "danger");
    assert.match(fallback.specialNotes[0], /Stage 4/);
  }
});

test("hell_succubus reports 0% classic STI and special abyssal hazard", () => {
  const succubus = {
    id: "p_hell",
    gender: "female",
    specialType: "hell_succubus",
    diseases: [],
    clues: [],
  };
  const res = evaluateActionRisk({
    actionId: "abyssal_unknown_contact",
    partner: succubus,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(res.level, "special");
  assert.equal(res.maxProb, 0);
  assert.equal(res.combinedProb, 0);
  assert.deepEqual(res.pathogens, []);
  assert.ok(res.specialNotes.length > 0);
});

test("UTI_CANDIDA-only partner evaluates as minor level", () => {
  const utiPartner = {
    id: "p_uti",
    gender: "female",
    diseases: ["UTI_CANDIDA"],
    clues: [],
  };
  const res = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: utiPartner,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(res.level, "minor");
  assert.equal(res.pathogens.length, 1);
  assert.equal(res.pathogens[0].id, "UTI_CANDIDA");
  assert.equal(res.pathogens[0].isMinor, true);
  assert.ok(Math.abs(res.pathogens[0].prob - 0.42 * 0.85) < 1e-9);
});

test("special hazards with UTI_CANDIDA-only prioritize special over minor", () => {
  const addictUti = {
    id: "p_addict_uti",
    gender: "female",
    specialType: "sex_addict",
    diseases: ["UTI_CANDIDA"],
    clues: [],
  };

  const addictCondom = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: addictUti,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(addictCondom.level, "special");
  assert.match(addictCondom.label, /特殊隐患/);
  assert.ok(addictCondom.specialNotes.some((n) => /1–3 轮/.test(n)));

  const addictRaw = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: addictUti,
    playerGender: "male",
    locale: "en",
  });
  assert.equal(addictRaw.level, "special");
  assert.match(addictRaw.label, /Special Hazard/);

  const puppyUti = {
    id: "p_puppy_uti",
    gender: "male",
    specialType: "energetic_puppy",
    diseases: ["UTI_CANDIDA"],
    clues: [],
  };
  const puppyRes = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: puppyUti,
    playerGender: "female",
    locale: "zh",
  });
  assert.equal(puppyRes.level, "special");

  const bioUti = {
    id: "p_bio_uti",
    gender: "female",
    specialType: "biohazard_host",
    diseases: ["UTI_CANDIDA"],
    clues: [],
  };
  const bioRes = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: bioUti,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(bioRes.level, "special");
});

test("sex_addict escalates non-minimal actions while leaving minimal actions safe", () => {
  const addictClean = {
    id: "p_addict_clean",
    gender: "female",
    specialType: "sex_addict",
    diseases: [],
    clues: [],
  };
  const addictCleanCondom = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: addictClean,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(addictCleanCondom.level, "special");
  assert.equal(addictCleanCondom.combinedProb, 0);
  assert.equal(addictCleanCondom.label, "特殊隐患 · 存在升级风险");
  assert.ok(addictCleanCondom.specialNotes.some((n) => /1–3 轮/.test(n)));

  const addictMinimal = evaluateActionRisk({
    actionId: "kissing",
    partner: addictClean,
    playerGender: "male",
    locale: "en",
  });
  assert.equal(addictMinimal.level, "safe");
  assert.deepEqual(addictMinimal.specialNotes, []);

  const addictWithHiv = {
    id: "p_addict_hiv",
    gender: "female",
    specialType: "sex_addict",
    diseases: ["HIV"],
    clues: [],
  };
  const addictCondomHiv = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: addictWithHiv,
    playerGender: "male",
    locale: "zh",
  });
  // fluid 0.02 * 0.85 = 0.017 (1.7%) < 0.25 -> must be "special", not "warn"
  assert.equal(addictCondomHiv.level, "special");
  assert.ok(Math.abs(addictCondomHiv.maxProb - 0.017) < 1e-9);
  assert.match(addictCondomHiv.label, /特殊隐患 · 感染风险 1\.7%/);
  assert.ok(addictCondomHiv.specialNotes.some((n) => /1–3 轮/.test(n)));
});

test("energetic_puppy respects pairing-specific forced-round boundary constraints", () => {
  const puppyClean = {
    id: "p_puppy_clean",
    gender: "male",
    specialType: "energetic_puppy",
    diseases: [],
    clues: [],
  };
  const puppyCleanRes = evaluateActionRisk({
    actionId: "outercourse",
    partner: puppyClean,
    playerGender: "female",
    locale: "en",
  });
  assert.equal(puppyCleanRes.level, "special");
  assert.equal(puppyCleanRes.label, "Special Hazard · Escalation Risk");
  assert.ok(puppyCleanRes.specialNotes.some((n) => /45%/.test(n)));

  // F_M forced extra action is vaginal_raw, so no_anal does NOT block forced extra round
  const puppyNoAnalFM = {
    id: "p_puppy_no_anal",
    gender: "male",
    specialType: "energetic_puppy",
    diseases: ["HIV"],
    clues: [{ constraint: "no_anal" }],
  };
  const puppyNoAnalFMRes = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: puppyNoAnalFM,
    playerGender: "female",
    locale: "zh",
  });
  assert.equal(puppyNoAnalFMRes.level, "special");
  assert.ok(puppyNoAnalFMRes.specialNotes.some((n) => /45%/.test(n)));

  // F_M with no_vaginal DOES block forced extra round
  const puppyNoVaginalFM = {
    id: "p_puppy_no_vag",
    gender: "male",
    specialType: "energetic_puppy",
    diseases: [],
    clues: [{ constraint: "no_vaginal" }],
  };
  const puppyBlockedRes = evaluateActionRisk({
    actionId: "outercourse",
    partner: puppyNoVaginalFM,
    playerGender: "female",
    locale: "zh",
  });
  assert.equal(puppyBlockedRes.level, "safe");
  assert.deepEqual(puppyBlockedRes.specialNotes, []);

  // M_M with no_anal DOES block forced extra round (forced action is anal_raw)
  const puppyNoAnalMM = {
    id: "p_puppy_mm",
    gender: "male",
    specialType: "energetic_puppy",
    diseases: [],
    clues: [{ constraint: "no_anal" }],
  };
  const puppyBlockedMMRes = evaluateActionRisk({
    actionId: "outercourse",
    partner: puppyNoAnalMM,
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(puppyBlockedMMRes.level, "safe");
  assert.deepEqual(puppyBlockedMMRes.specialNotes, []);
});

test("specialType fallback handles omitted and empty-string partner.specialType", () => {
  const omittedRes = evaluateActionRisk({
    actionId: "outercourse",
    partner: { id: "p_fallback", gender: "female", diseases: [], clues: [] },
    playerGender: "male",
    specialType: "sex_addict",
    locale: "zh",
  });
  assert.equal(omittedRes.level, "special");
  assert.ok(omittedRes.specialNotes.some((n) => /1–3 轮/.test(n)));

  const emptyStringRes = evaluateActionRisk({
    actionId: "outercourse",
    partner: {
      id: "p_fallback_empty",
      gender: "female",
      specialType: "",
      diseases: [],
      clues: [],
    },
    playerGender: "male",
    specialType: "sex_addict",
    locale: "zh",
  });
  assert.equal(emptyStringRes.level, "special");
  assert.ok(emptyStringRes.specialNotes.some((n) => /1–3 轮/.test(n)));
});

test("penetrative condom actions show 18% compromised-condom note or 4% baseline tear note", () => {
  const badCondomPartner = {
    id: "p_bad_condom",
    gender: "female",
    diseases: ["HIV"],
    clues: [{ id: "env_expired_condoms" }],
  };
  const badCondomRes = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: badCondomPartner,
    playerGender: "male",
    locale: "en",
  });
  assert.ok(badCondomRes.specialNotes.some((n) => /18%/.test(n)));

  const regularStiPartner = {
    id: "p_regular_sti",
    gender: "female",
    diseases: ["HIV"],
    clues: [],
  };
  const baselineZh = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: regularStiPartner,
    playerGender: "male",
    locale: "zh",
  });
  assert.ok(baselineZh.specialNotes.some((n) => /4%|破套兜底/.test(n)));

  const baselineEn = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: regularStiPartner,
    playerGender: "male",
    locale: "en",
  });
  assert.ok(baselineEn.specialNotes.some((n) => /4%|Baseline/i.test(n)));

  const utiOnlyRes = evaluateActionRisk({
    actionId: "vaginal_condom",
    partner: { id: "p_uti_only", gender: "female", diseases: ["UTI_CANDIDA"], clues: [] },
    playerGender: "male",
    locale: "zh",
  });
  assert.deepEqual(utiOnlyRes.specialNotes, []);
});

test("duplicate partner.diseases entries are deduplicated without inflating combinedProb", () => {
  const dupPartner = {
    id: "p_dup",
    gender: "female",
    diseases: ["HIV", "HIV", "GONORRHEA", "GONORRHEA"],
    clues: [],
  };
  const res = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: dupPartner,
    playerGender: "male",
    locale: "zh",
  });
  const hivMF = 0.64 * 0.85;
  const gonMF = 0.74 * 0.85;
  const expectedCombined = 1 - (1 - hivMF) * (1 - gonMF);
  assert.equal(res.pathogens.length, 2);
  assert.deepEqual(
    res.pathogens.map((p) => p.id),
    ["GONORRHEA", "HIV"]
  );
  assert.ok(Math.abs(res.combinedProb - expectedCombined) < 1e-9);

  const dupDoll = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: {
      id: "p_dup_doll",
      gender: "female",
      specialType: "rented_doll",
      dollSanitized: false,
      diseases: ["GONORRHEA", "GONORRHEA"],
      clues: [],
    },
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(dupDoll.pathogens.length, 1);
  assert.ok(Math.abs(dupDoll.combinedProb - 0.34 * 1.55) < 1e-9);
});

test("invalid inputs, null/omitted options, and prototype-chain keys safely evaluate as safe", () => {
  for (const res of [
    evaluateActionRisk(),
    evaluateActionRisk(null),
    evaluateActionRisk({ actionId: "vaginal_raw", partner: null, locale: "zh" }),
    evaluateActionRisk({
      actionId: "nonexistent_action",
      partner: { id: "p_valid", gender: "female", diseases: ["HIV"], clues: [] },
      locale: "zh",
    }),
    evaluateActionRisk({
      actionId: "constructor",
      partner: { id: "p_valid", gender: "female", diseases: ["HIV"], clues: [] },
      locale: "zh",
    }),
    evaluateActionRisk({
      actionId: "toString",
      partner: { id: "p_valid", gender: "female", diseases: ["HIV"], clues: [] },
      locale: "en",
    }),
  ]) {
    assert.equal(res.level, "safe");
    assert.equal(res.maxProb, 0);
    assert.equal(res.combinedProb, 0);
    assert.deepEqual(res.pathogens, []);
    assert.deepEqual(res.specialNotes, []);
  }

  const protoDiseasesRes = evaluateActionRisk({
    actionId: "vaginal_raw",
    partner: {
      id: "p_proto_diseases",
      gender: "female",
      diseases: ["constructor", "toString", "__proto__"],
      clues: [],
    },
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(protoDiseasesRes.level, "safe");
  assert.deepEqual(protoDiseasesRes.pathogens, []);

  const protoDollRes = evaluateActionRisk({
    actionId: "rented_doll_protocol",
    partner: {
      id: "p_proto_doll",
      gender: "female",
      specialType: "rented_doll",
      dollSanitized: false,
      diseases: ["constructor", "toString"],
      clues: [],
    },
    playerGender: "male",
    locale: "zh",
  });
  assert.equal(protoDollRes.level, "special");
  assert.deepEqual(protoDollRes.pathogens, []);
});
