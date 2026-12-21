import { r as React, j as jsxRuntime } from "./vendor-react-BgWCUZd2.js";
import { TRAINER_ITEM_KEYS, TRAINER_REFILL_FLOOR } from "./trainer-logic.js";

const COPY = {
  zh: {
    toggleBtn: "🛠️ 防线辅助修改器",
    openHint: "收起",
    closedHint: "展开",
    meters: {
      urge: { label: "欲望值", accent: "#fb7185" },
      anxiety: { label: "焦虑值", accent: "#fbbf24" },
      stamina: { label: "体力值", accent: "#34d399" },
    },
    zeroBtn: "归零",
    fullBtn: "满格",
    v3Title: "3.0 经济 & 补给",
    cashAddBtn: "+¥1,000",
    condomLabel: (n) => `🛡️ 避孕套 ×${n}`,
    condomAddBtn: "+3",
    refillSuppliesBtn: "补满全部药剂",
    itemsTitle: "随身道具数量",
    refillBtn: `一键补满 (≥${TRAINER_REFILL_FLOOR})`,
    items: {
      testkit: { label: "七联快检", icon: "🧪" },
      lights: { label: "强光开灯", icon: "🔦" },
      coldShower: { label: "冰水澡", icon: "🚿" },
      pep: { label: "72h PEP", icon: "💊" },
    },
    latentLabel: (count) => `潜伏感染 ${count}`,
    lockedBadge: "🔒 存在封锁",
    unlockedBadge: "🔓 无封锁",
    cleanseBtn: "清除已潜伏感染 & 解除锁死",
  },
  en: {
    toggleBtn: "🛠️ Defense Trainer",
    openHint: "Hide",
    closedHint: "Open",
    meters: {
      urge: { label: "Urge", accent: "#fb7185" },
      anxiety: { label: "Anxiety", accent: "#fbbf24" },
      stamina: { label: "Stamina", accent: "#34d399" },
    },
    zeroBtn: "Zero",
    fullBtn: "Max",
    v3Title: "V3 Cash & Supplies",
    cashAddBtn: "+¥1,000",
    condomLabel: (n) => `🛡️ Condoms ×${n}`,
    condomAddBtn: "+3",
    refillSuppliesBtn: "Refill All Supplies",
    itemsTitle: "Tactical Kit Stock",
    refillBtn: `Refill All (≥${TRAINER_REFILL_FLOOR})`,
    items: {
      testkit: { label: "7-Panel Kit", icon: "🧪" },
      lights: { label: "Bright Lights", icon: "🔦" },
      coldShower: { label: "Cold Shower", icon: "🚿" },
      pep: { label: "72h PEP", icon: "💊" },
    },
    latentLabel: (count) => `Latent ${count}`,
    lockedBadge: "🔒 Locked",
    unlockedBadge: "🔓 Unlocked",
    cleanseBtn: "Clear Infections & Unlock",
  },
};

function sanitizeMeterDisplay(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value)))
    : 0;
}

function sanitizeCountDisplay(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
}

/**
 * Independent collapsible trainer panel for real-time state adjustments.
 * Controls remain unconditionally enabled regardless of meltdown or urge locks.
 */
export function TrainerPanel({ state, locale = "zh", onPatchState, onTap }) {
  const [open, setOpen] = React.useState(false);

  if (!state) return null;

  const isZh = locale === "zh";
  const text = COPY[isZh ? "zh" : "en"] || COPY.zh;

  const triggerTap = () => {
    if (onTap) onTap();
  };

  const applyPatch = (patch, withTap = true) => {
    if (withTap) triggerTap();
    if (onPatchState) onPatchState(patch);
  };

  const latentCount = Array.isArray(state.activeInfections)
    ? state.activeInfections.length
    : 0;

  const urgeValue = sanitizeMeterDisplay(state.urge);
  const anxietyValue = sanitizeMeterDisplay(state.anxiety);
  const hasStamina = typeof state.stamina === "number";
  const staminaValue = hasStamina ? sanitizeMeterDisplay(state.stamina) : 100;
  const hasSupplies = Boolean(state.supplies && typeof state.supplies === "object");
  const cashValue = sanitizeCountDisplay(state.cash);
  const condomCount = sanitizeCountDisplay(state.supplies?.condom);
  const chastityDays = sanitizeCountDisplay(state.chastityLockDaysLeft);
  const partner = state.currentPartner;

  const hasLock =
    Boolean(partner?.demonBoundToBed) ||
    Boolean(partner?.demonLightsBroken) ||
    Boolean(partner?.demonShowerBroken) ||
    Boolean(partner?.demonPepBroken) ||
    Boolean(state.activeRunEffect?.lockClinic) ||
    Boolean(state.activeRunEffect?.lockTools) ||
    chastityDays > 0 ||
    urgeValue >= 100 ||
    anxietyValue >= 100;

  const meterConfigs = [
    { key: "urge", value: urgeValue, resetTo: 0, resetLabel: text.zeroBtn, meta: text.meters.urge },
    { key: "anxiety", value: anxietyValue, resetTo: 0, resetLabel: text.zeroBtn, meta: text.meters.anxiety },
    ...(hasStamina
      ? [{ key: "stamina", value: staminaValue, resetTo: 100, resetLabel: text.fullBtn, meta: text.meters.stamina }]
      : []),
  ];

  return jsxRuntime.jsxs("div", {
    "data-trainer-panel": "true",
    style: { display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" },
    children: [
      jsxRuntime.jsxs("button", {
        type: "button",
        "data-trainer-toggle": "true",
        "aria-expanded": open,
        onClick: () => {
          triggerTap();
          setOpen((prev) => !prev);
        },
        className: "surface-etched w-full cursor-pointer rounded-xl",
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          minHeight: "38px",
          padding: "7px 12px",
          fontSize: "12px",
          fontWeight: 700,
          color: open ? "#fef3c7" : "#fde68a",
          background: open ? "rgba(217, 119, 6, 0.24)" : "rgba(245, 158, 11, 0.12)",
          border: "1px solid rgba(251, 191, 36, 0.45)",
          transition: "background 150ms ease, border-color 150ms ease",
        },
        children: [
          jsxRuntime.jsx("span", { children: text.toggleBtn }),
          jsxRuntime.jsx("span", {
            style: { fontSize: "11px", opacity: 0.85 },
            children: `${open ? "▴" : "▾"} ${open ? text.openHint : text.closedHint}`,
          }),
        ],
      }),
      open &&
        jsxRuntime.jsxs("div", {
          className: "surface-recessed rounded-xl",
          style: {
            padding: "10px 12px",
            border: "1px solid rgba(251, 191, 36, 0.35)",
            background: "rgba(24, 18, 12, 0.72)",
            color: "#fef3c7",
            fontSize: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          },
          children: [
            meterConfigs.map((meter) =>
              jsxRuntime.jsxs(
                "div",
                {
                  style: { display: "flex", flexDirection: "column", gap: "4px" },
                  children: [
                    jsxRuntime.jsxs("div", {
                      style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                      },
                      children: [
                        jsxRuntime.jsx("span", {
                          style: { fontWeight: 700, fontSize: "11.5px", color: meter.meta.accent },
                          children: `${meter.meta.label}: ${meter.value}%`,
                        }),
                        jsxRuntime.jsx("button", {
                          type: "button",
                          "data-trainer-zero": meter.key,
                          onClick: () => applyPatch({ [meter.key]: meter.resetTo }),
                          className: "surface-etched cursor-pointer rounded-xl",
                          style: {
                            padding: "2px 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            color: "#fde68a",
                            background: "rgba(255, 255, 255, 0.08)",
                            border: "1px solid rgba(255, 255, 255, 0.16)",
                          },
                          children: meter.resetLabel,
                        }),
                      ],
                    }),
                    jsxRuntime.jsx("input", {
                      type: "range",
                      min: 0,
                      max: 100,
                      step: 1,
                      value: meter.value,
                      "data-trainer-slider": meter.key,
                      "aria-label": meter.meta.label,
                      onChange: (event) =>
                        applyPatch({ [meter.key]: Number(event.target.value) }, false),
                      style: {
                        width: "100%",
                        accentColor: meter.meta.accent,
                        cursor: "pointer",
                      },
                    }),
                  ],
                },
                meter.key
              )
            ),
            jsxRuntime.jsxs("div", {
              style: {
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                paddingTop: "8px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              },
              children: [
                jsxRuntime.jsxs("div", {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  },
                  children: [
                    jsxRuntime.jsx("span", {
                      style: { fontSize: "11px", fontWeight: 700, opacity: 0.9 },
                      children: text.itemsTitle,
                    }),
                    jsxRuntime.jsx("button", {
                      type: "button",
                      "data-trainer-refill": "true",
                      onClick: () => applyPatch({ refillItems: true }),
                      className: "surface-etched cursor-pointer rounded-xl",
                      style: {
                        padding: "3px 9px",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#a7f3d0",
                        background: "rgba(16, 185, 129, 0.18)",
                        border: "1px solid rgba(52, 211, 153, 0.4)",
                      },
                      children: text.refillBtn,
                    }),
                  ],
                }),
                jsxRuntime.jsx("div", {
                  style: {
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "6px",
                  },
                  children: TRAINER_ITEM_KEYS.map((key) => {
                    const itemMeta = text.items[key];
                    const count = sanitizeCountDisplay(state.items?.[key]);
                    return jsxRuntime.jsxs(
                      "div",
                      {
                        style: {
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "4px",
                          padding: "5px 7px",
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.05)",
                          border: "1px solid rgba(255, 255, 255, 0.1)",
                        },
                        children: [
                          jsxRuntime.jsxs("span", {
                            style: {
                              fontSize: "11px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              minWidth: 0,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            },
                            children: [
                              jsxRuntime.jsx("span", { children: itemMeta.icon }),
                              jsxRuntime.jsx("span", { children: `${itemMeta.label} ×${count}` }),
                            ],
                          }),
                          jsxRuntime.jsx("button", {
                            type: "button",
                            "data-trainer-add-item": key,
                            onClick: () => applyPatch({ itemsDelta: { [key]: 1 } }),
                            className: "surface-etched cursor-pointer rounded-xl",
                            style: {
                              padding: "1px 7px",
                              fontSize: "11px",
                              fontWeight: 700,
                              color: "#e0f2fe",
                              background: "rgba(56, 189, 248, 0.18)",
                              border: "1px solid rgba(56, 189, 248, 0.4)",
                              flexShrink: 0,
                            },
                            children: "+1",
                          }),
                        ],
                      },
                      key
                    );
                  }),
                }),
              ],
            }),
            hasSupplies &&
              jsxRuntime.jsxs("div", {
                style: {
                  borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                  paddingTop: "8px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                },
                children: [
                  jsxRuntime.jsxs("div", {
                    style: {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "6px",
                    },
                    children: [
                      jsxRuntime.jsx("span", {
                        style: { fontSize: "11px", fontWeight: 700, color: "#fde68a" },
                        children: `${text.v3Title} · ¥${cashValue.toLocaleString("en-US")}`,
                      }),
                      jsxRuntime.jsx("button", {
                        type: "button",
                        "data-trainer-add-cash": "true",
                        onClick: () => applyPatch({ cashDelta: 1000 }),
                        className: "surface-etched cursor-pointer rounded-xl",
                        style: {
                          padding: "2px 9px",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#fde68a",
                          background: "rgba(245, 158, 11, 0.18)",
                          border: "1px solid rgba(251, 191, 36, 0.45)",
                        },
                        children: text.cashAddBtn,
                      }),
                    ],
                  }),
                  jsxRuntime.jsxs("div", {
                    style: {
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "6px",
                    },
                    children: [
                      jsxRuntime.jsxs("div", {
                        style: {
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "4px",
                          padding: "5px 7px",
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.05)",
                          border: "1px solid rgba(255, 255, 255, 0.1)",
                        },
                        children: [
                          jsxRuntime.jsx("span", {
                            style: { fontSize: "11px", whiteSpace: "nowrap" },
                            children: text.condomLabel(condomCount),
                          }),
                          jsxRuntime.jsx("button", {
                            type: "button",
                            "data-trainer-add-condom": "true",
                            onClick: () => applyPatch({ suppliesDelta: { condom: 3 } }),
                            className: "surface-etched cursor-pointer rounded-xl",
                            style: {
                              padding: "1px 7px",
                              fontSize: "11px",
                              fontWeight: 700,
                              color: "#e0f2fe",
                              background: "rgba(56, 189, 248, 0.18)",
                              border: "1px solid rgba(56, 189, 248, 0.4)",
                              flexShrink: 0,
                            },
                            children: text.condomAddBtn,
                          }),
                        ],
                      }),
                      jsxRuntime.jsx("button", {
                        type: "button",
                        "data-trainer-refill-supplies": "true",
                        onClick: () => applyPatch({ refillItems: true, refillSupplies: true }),
                        className: "surface-etched cursor-pointer rounded-xl",
                        style: {
                          padding: "5px 8px",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#a7f3d0",
                          background: "rgba(16, 185, 129, 0.18)",
                          border: "1px solid rgba(52, 211, 153, 0.4)",
                        },
                        children: text.refillSuppliesBtn,
                      }),
                    ],
                  }),
                ],
              }),
            jsxRuntime.jsxs("div", {
              style: {
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                paddingTop: "8px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              },
              children: [
                jsxRuntime.jsxs("div", {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "6px",
                    flexWrap: "wrap",
                    fontSize: "11px",
                  },
                  children: [
                    jsxRuntime.jsx("span", {
                      "data-trainer-latent-count": latentCount,
                      style: {
                        padding: "2px 8px",
                        borderRadius: "9999px",
                        fontWeight: 600,
                        background:
                          latentCount > 0
                            ? "rgba(244, 63, 94, 0.22)"
                            : "rgba(16, 185, 129, 0.18)",
                        border:
                          latentCount > 0
                            ? "1px solid rgba(244, 63, 94, 0.45)"
                            : "1px solid rgba(52, 211, 153, 0.35)",
                        color: latentCount > 0 ? "#ffe4e6" : "#d1fae5",
                      },
                      children: text.latentLabel(latentCount),
                    }),
                    jsxRuntime.jsx("span", {
                      "data-trainer-lock-status": hasLock ? "locked" : "unlocked",
                      style: {
                        padding: "2px 8px",
                        borderRadius: "9999px",
                        fontWeight: 600,
                        background: hasLock
                          ? "rgba(217, 70, 239, 0.22)"
                          : "rgba(255, 255, 255, 0.08)",
                        border: hasLock
                          ? "1px solid rgba(217, 70, 239, 0.45)"
                          : "1px solid rgba(255, 255, 255, 0.16)",
                        color: hasLock ? "#fae8ff" : "#e2e8f0",
                      },
                      children: hasLock ? text.lockedBadge : text.unlockedBadge,
                    }),
                  ],
                }),
                jsxRuntime.jsx("button", {
                  type: "button",
                  "data-trainer-cleanse": "true",
                  onClick: () => {
                    const patch = { clearInfections: true, unlockAll: true };
                    if (urgeValue >= 100) {
                      patch.urge = 0;
                    }
                    if (anxietyValue >= 100) {
                      patch.anxiety = 0;
                    }
                    applyPatch(patch);
                  },
                  className: "surface-etched w-full cursor-pointer rounded-xl",
                  style: {
                    padding: "6px 10px",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    color: "#ffe4e6",
                    background: "rgba(225, 29, 72, 0.22)",
                    border: "1px solid rgba(251, 113, 133, 0.45)",
                  },
                  children: text.cleanseBtn,
                }),
              ],
            }),
          ],
        }),
    ],
  });
}
