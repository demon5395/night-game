import { r as React, j as jsxRuntime } from "./vendor-react-BgWCUZd2.js";
import { a as PATHOGENS } from "./game-data-IBYc_x_A.js";
import {
  evaluateActionRisk,
  formatPercent,
  getLocalized,
} from "./risk-radar.js";

const PERSONALITY_LABELS = {
  zh: {
    chill: "随和坦率",
    guarded: "敏感戒备",
    proud: "自尊要强",
    reckless: "放飞冲动",
    transactional: "利益明码",
    naive: "涉世未深",
    unfathomable: "不可名状",
    synthetic: "仿生程序",
  },
  en: {
    chill: "Chill",
    guarded: "Guarded",
    proud: "Proud",
    reckless: "Reckless",
    transactional: "Transactional",
    naive: "Naive",
    unfathomable: "Unfathomable",
    synthetic: "Synthetic",
  },
};

const HIGH_RISK_SPECIALS = new Set([
  "biohazard_host",
  "hell_succubus",
  "sex_addict",
  "catfish",
]);

function buildDiagnosticSummary(partner, locale, specialLabels) {
  const isZh = locale !== "en";
  const diseaseIds = Array.isArray(partner?.diseases)
    ? Array.from(new Set(partner.diseases.filter((id) => typeof id === "string")))
    : [];
  const realStiIds = diseaseIds.filter((id) => id !== "UTI_CANDIDA");
  const hasMinorOnly = realStiIds.length === 0 && diseaseIds.includes("UTI_CANDIDA");
  const specialType = partner?.specialType || null;
  const isUnsanitizedDoll = specialType === "rented_doll" && partner?.dollSanitized === false;
  const hasHighRiskSpecial =
    (specialType && HIGH_RISK_SPECIALS.has(specialType)) || isUnsanitizedDoll;

  let verdict;
  if (realStiIds.length > 0) {
    verdict = {
      level: "danger",
      title: isZh
        ? `⚠️ 有问题 · 携带 ${realStiIds.length} 种真实传染病`
        : `⚠️ High Risk · Carries ${realStiIds.length} STI(s)`,
      border: "rgba(244, 63, 94, 0.55)",
      bg: "rgba(76, 5, 25, 0.72)",
      text: "#ffe4e6",
      badgeBg: "rgba(244, 63, 94, 0.25)",
    };
  } else if (hasHighRiskSpecial) {
    verdict = {
      level: "special_risk",
      title: isZh
        ? "⚠️ 存在特殊机制隐患（需警惕失控/陷阱）"
        : "⚠️ Special Hazard Archetype Detected",
      border: "rgba(217, 70, 239, 0.55)",
      bg: "rgba(59, 7, 100, 0.55)",
      text: "#fae8ff",
      badgeBg: "rgba(217, 70, 239, 0.25)",
    };
  } else if (hasMinorOnly) {
    verdict = {
      level: "minor",
      title: isZh
        ? "🟡 轻微虚惊 · 仅含非经典 STI 菌群失调"
        : "🟡 Minor Scare · Non-STI Flora Imbalance Only",
      border: "rgba(245, 158, 11, 0.5)",
      bg: "rgba(69, 26, 3, 0.6)",
      text: "#fef3c7",
      badgeBg: "rgba(245, 158, 11, 0.22)",
    };
  } else {
    verdict = {
      level: "clean",
      title: isZh
        ? "✅ 确认没问题 · 健康对象（无携带病原体）"
        : "✅ Clean Partner · No Pathogens Detected",
      border: "rgba(16, 185, 129, 0.5)",
      bg: "rgba(2, 44, 34, 0.65)",
      text: "#d1fae5",
      badgeBg: "rgba(16, 185, 129, 0.22)",
    };
  }

  const diseases = diseaseIds.map((id) => {
    const info = Object.hasOwn(PATHOGENS, id) ? PATHOGENS[id] : null;
    const name = info ? getLocalized(info.name, locale) : id;
    const windowDays = info?.windowDays ?? "?";
    const curable = info
      ? info.curable
        ? isZh
          ? "可治愈"
          : "Curable"
        : isZh
          ? "不可根治"
          : "Chronic"
      : isZh
        ? "未知"
        : "Unknown";
    return { id, name, windowDays, curable, isMinor: id === "UTI_CANDIDA" };
  });

  const specialEntry =
    specialType && specialLabels && Object.hasOwn(specialLabels, specialType)
      ? specialLabels[specialType]
      : null;
  let specialText = specialEntry ? getLocalized(specialEntry, locale) : specialType;
  if (specialType === "rented_doll") {
    const statusLabel =
      partner?.dollSanitized === false
        ? isZh
          ? "（未消毒·污染警告）"
          : "(Unsanitized!)"
        : isZh
          ? "（已深度消毒·干净）"
          : "(Sanitized)";
    specialText = `${specialText} ${statusLabel}`;
  }

  const personalityMap = PERSONALITY_LABELS[isZh ? "zh" : "en"] || PERSONALITY_LABELS.zh;
  const personalityKey = partner?.personality;
  const personalityText =
    typeof personalityKey === "string" && Object.hasOwn(personalityMap, personalityKey)
      ? personalityMap[personalityKey]
      : personalityKey || "-";

  const clues = Array.isArray(partner?.clues) ? partner.clues : [];
  const riskyClues = clues.filter((c) => c?.severity === "critical" || c?.severity === "warning");

  return { verdict, diseases, specialText, personalityText, riskyClues };
}

const RISK_LEVEL_STYLES = {
  safe: {
    border: "rgba(16, 185, 129, 0.48)",
    bg: "rgba(2, 44, 34, 0.58)",
    text: "#d1fae5",
    chipBg: "rgba(16, 185, 129, 0.2)",
  },
  minor: {
    border: "rgba(245, 158, 11, 0.5)",
    bg: "rgba(69, 26, 3, 0.58)",
    text: "#fef3c7",
    chipBg: "rgba(245, 158, 11, 0.22)",
  },
  special: {
    border: "rgba(217, 70, 239, 0.55)",
    bg: "rgba(59, 7, 100, 0.54)",
    text: "#fae8ff",
    chipBg: "rgba(217, 70, 239, 0.24)",
  },
  warn: {
    border: "rgba(249, 115, 22, 0.55)",
    bg: "rgba(67, 20, 7, 0.58)",
    text: "#ffedd5",
    chipBg: "rgba(249, 115, 22, 0.24)",
  },
  danger: {
    border: "rgba(244, 63, 94, 0.58)",
    bg: "rgba(76, 5, 25, 0.66)",
    text: "#ffe4e6",
    chipBg: "rgba(244, 63, 94, 0.26)",
  },
};

/**
 * Compact per-action risk badge rendered inside action cards when PartnerInspector is open.
 */
export function ActionRiskBadge({
  actionId,
  partner,
  playerGender,
  locale = "zh",
  disguised = false,
}) {
  if (!partner) return null;

  const isZh = locale !== "en";

  if (disguised) {
    return jsxRuntime.jsx("div", {
      "data-action-risk-badge": actionId || "",
      "data-risk-disguised": "true",
      style: {
        marginTop: "6px",
        padding: "4px 8px",
        borderRadius: "8px",
        border: "1px solid rgba(167, 139, 250, 0.42)",
        background: "rgba(46, 16, 101, 0.52)",
        color: "#ede9fe",
        fontSize: "10.5px",
        lineHeight: 1.35,
        fontWeight: 600,
      },
      children: isZh
        ? "🫥 惊恐盲选遮蔽中（可先在防线修改器降焦虑）"
        : "🫥 Hidden by Panic (lower Anxiety in Trainer)",
    });
  }

  if (!actionId) return null;

  const result = evaluateActionRisk({ actionId, partner, playerGender, locale });
  const palette = RISK_LEVEL_STYLES[result.level] || RISK_LEVEL_STYLES.safe;
  const notes = Array.isArray(result.specialNotes)
    ? result.specialNotes.filter(Boolean)
    : [];

  return jsxRuntime.jsxs("div", {
    "data-action-risk-badge": actionId,
    "data-risk-level": result.level,
    style: {
      marginTop: "6px",
      padding: "4px 8px",
      borderRadius: "8px",
      border: `1px solid ${palette.border}`,
      background: palette.bg,
      color: palette.text,
      fontSize: "10.5px",
      lineHeight: 1.35,
      display: "flex",
      flexDirection: "column",
      gap: "3px",
    },
    children: [
      jsxRuntime.jsxs("div", {
        style: {
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "4px",
        },
        children: [
          jsxRuntime.jsx("span", {
            style: { fontWeight: 700 },
            children: result.label,
          }),
          result.pathogens.map((item) =>
            jsxRuntime.jsx(
              "span",
              {
                style: {
                  padding: "1px 6px",
                  borderRadius: "9999px",
                  fontSize: "10px",
                  fontWeight: 600,
                  background: palette.chipBg,
                  border: `1px solid ${palette.border}`,
                },
                children: `${item.name} ${formatPercent(item.prob)}`,
              },
              item.id
            )
          ),
        ],
      }),
      notes.map((note, idx) =>
        jsxRuntime.jsx(
          "div",
          {
            style: {
              fontSize: "10px",
              lineHeight: 1.35,
              opacity: 0.92,
              wordBreak: "break-word",
            },
            children: note,
          },
          `${idx}-${note}`
        )
      ),
    ],
  });
}

/**
 * Direct risk inspection button + diagnostic panel for the current date partner.
 * Supports optional controlled `open` + `onToggle` props, falling back to internal state.
 */
export function PartnerInspector({
  partner,
  locale = "zh",
  specialLabels,
  onTap,
  open: controlledOpen,
  onToggle,
}) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isControlled = typeof controlledOpen === "boolean";
  const open = isControlled ? controlledOpen : internalOpen;

  React.useEffect(() => {
    if (!isControlled) {
      setInternalOpen(false);
    }
  }, [partner?.id, isControlled]);

  if (!partner) return null;

  const isZh = locale !== "en";
  const summary = open ? buildDiagnosticSummary(partner, locale, specialLabels) : null;

  const toggleOpen = () => {
    if (onTap) onTap();
    if (isControlled) {
      if (onToggle) onToggle();
    } else {
      setInternalOpen((prev) => !prev);
      if (onToggle) onToggle();
    }
  };

  return jsxRuntime.jsxs("div", {
    style: { display: "flex", flexDirection: "column", gap: "8px", marginTop: "2px" },
    children: [
      jsxRuntime.jsxs("button", {
        type: "button",
        "aria-expanded": open,
        onClick: toggleOpen,
        className: "surface-etched w-full cursor-pointer rounded-xl",
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
          minHeight: "38px",
          padding: "7px 12px",
          fontSize: "12px",
          fontWeight: 700,
          color: open ? "#e0f2fe" : "#cffafe",
          background: open ? "rgba(8, 145, 178, 0.24)" : "rgba(6, 182, 212, 0.12)",
          border: "1px solid rgba(34, 211, 238, 0.45)",
          transition: "background 150ms ease, border-color 150ms ease",
        },
        children: [
          jsxRuntime.jsx("span", { children: "🔍" }),
          jsxRuntime.jsx("span", {
            children: open
              ? isZh
                ? "收起真实风险辨识"
                : "Hide Direct Risk Check"
              : isZh
                ? "一键辨识：这人是否有问题"
                : "Direct Check: Is Partner Safe?",
          }),
        ],
      }),
      open &&
        summary &&
        jsxRuntime.jsxs("div", {
          className: "surface-recessed rounded-xl",
          style: {
            padding: "10px 12px",
            border: `1px solid ${summary.verdict.border}`,
            background: summary.verdict.bg,
            color: summary.verdict.text,
            fontSize: "12px",
            lineHeight: 1.5,
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          },
          children: [
            jsxRuntime.jsx("div", {
              style: { fontWeight: 700, fontSize: "12.5px" },
              children: summary.verdict.title,
            }),
            summary.diseases.length > 0 &&
              jsxRuntime.jsxs("div", {
                style: { display: "flex", flexDirection: "column", gap: "4px" },
                children: [
                  jsxRuntime.jsx("div", {
                    style: { opacity: 0.85, fontSize: "11px" },
                    children: isZh ? "实际潜伏病原体：" : "Actual Pathogens:",
                  }),
                  jsxRuntime.jsx("div", {
                    style: { display: "flex", flexWrap: "wrap", gap: "5px" },
                    children: summary.diseases.map((d) =>
                      jsxRuntime.jsx(
                        "span",
                        {
                          style: {
                            padding: "2px 8px",
                            borderRadius: "9999px",
                            fontSize: "11px",
                            fontWeight: 600,
                            background: summary.verdict.badgeBg,
                            border: `1px solid ${summary.verdict.border}`,
                          },
                          children: `${d.name} · ${d.curable} (${isZh ? "窗口期" : "Win"} ${d.windowDays}d)`,
                        },
                        d.id
                      )
                    ),
                  }),
                ],
              }),
            jsxRuntime.jsxs("div", {
              style: {
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                fontSize: "11px",
                opacity: 0.92,
              },
              children: [
                jsxRuntime.jsx("span", {
                  children: `${isZh ? "性格倾向" : "Personality"}: ${summary.personalityText}`,
                }),
                summary.specialText &&
                  jsxRuntime.jsx("span", {
                    children: `${isZh ? "特殊身份" : "Archetype"}: ${summary.specialText}`,
                  }),
              ],
            }),
            summary.riskyClues.length > 0 &&
              jsxRuntime.jsxs("div", {
                style: {
                  fontSize: "11px",
                  opacity: 0.88,
                  borderTop: "1px solid rgba(255,255,255,0.12)",
                  paddingTop: "5px",
                },
                children: [
                  jsxRuntime.jsx("div", {
                    style: { fontWeight: 600, marginBottom: "2px" },
                    children: isZh
                      ? `潜在异常体征/线索（${summary.riskyClues.length} 条）：`
                      : `Hidden / Risky Clues (${summary.riskyClues.length}):`,
                  }),
                  summary.riskyClues.slice(0, 3).map((clue, idx) =>
                    jsxRuntime.jsx(
                      "div",
                      {
                        style: { opacity: 0.9 },
                        children: `• ${getLocalized(clue.text, locale)}`,
                      },
                      clue.id || idx
                    )
                  ),
                ],
              }),
          ],
        }),
    ],
  });
}
