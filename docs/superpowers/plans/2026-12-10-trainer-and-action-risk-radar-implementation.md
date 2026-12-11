# 防线辅助修改器与动作风险透视 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为本地版《月抛模拟器 2.0》增加独立的「防线辅助修改器」折叠面板，并将「一键辨识」与右侧亲密动作卡片联动，展开时实时显示针对当前对象的真实暴露风险与病原体标签。

**Architecture:** 采用「独立可读 ES Module + 最小化主包挂接」方案：新建纯计算模块 `assets/risk-radar.js` 与 `assets/trainer-logic.js`（均可用 `node --test` 直接单测），新建 React UI 模块 `assets/trainer-panel.js`，扩展 `assets/partner-inspector.js` 为受控可联动模式，最后在 `assets/index-BFEG1N3B.js` 的 `Vo` / `po` / `Ui` / `qi` / `uo` 五处做最小化挂接。

**Tech Stack:** 原生浏览器 ES Modules、React 19 (`./vendor-react-BgWCUZd2.js`)、`game-data-7ekVHjFI.js` 导出引擎、预编译 CSS 类 (`surface-etched` / `surface-recessed`) + inline style、Node.js v24 内置测试运行器 (`node --test`)。

**Spec:** [2026-12-10-trainer-and-action-risk-radar-design.md](file:///C:/Users/Administrator/Downloads/midnight-gamble-main/midnight-gamble-main/docs/superpowers/specs/2026-12-10-trainer-and-action-risk-radar-design.md)

## Global Constraints

- 直接兼容浏览器原生 ES Module 运行，不引入构建工具或额外第三方依赖。
- 新增 UI 样式不得依赖 `assets/index-CbwDM9j2.css` 未包含的新 Tailwind 工具类，统一沿用现有容器类与 inline `style`。
- 「一键辨识」与「防线修改器」保持为独立入口按钮，互不阻塞；即使处于欲望 100% 锁死、惊恐盲选或双维熔断，修改器仍可正常操作。
- 动作风险透视纯只读计算，不得修改 `game-data-7ekVHjFI.js` 的实际随机数与结算函数 `ea`。
- 全界面支持 `zh` 与 `en` 双语切换。
- 当前项目目录不是 Git 仓库，所有任务均跳过 `git commit` 步骤并如实标注。

## Review Focus

- `urge` / `anxiety` 收到 `NaN`、`undefined`、负数或超过 `100` 的输入时，必须安全钳位/忽略而不破坏 React 状态。
- 切换下一位约会对象（`partner.id` 改变）时，右侧动作卡片上的风险透视必须随 `inspectorOpen` 自动归位收起，不得残留上一位对象的透视结果。
- 当对象仅含 `UTI_CANDIDA`（非经典 STI 虚惊）或携带 `HIV`/`HEPATITIS_B` 等高危病原体但当前动作（如隔衣蹭蹭或戴套）传播率极低/为 `0` 时，卡片风险提示必须如实区分「本动作安全」与「存在特殊机制隐患（如 `biohazard_host` 撕套、`sex_addict` 强行加赛、破套风险）」。
- 当对象为 `rented_doll`（暗网仿生机）时，若 `dollSanitized === true` 应显示安全；若未消毒则需按消毒免疫表排除 `HIV`/`SYPHILIS`/`CRABS`/`SCABIES` 并标注程序阶段风险。
- 当对象为 `hell_succubus`（深渊魅魔）或处于高欲床架封锁 `demonBoundToBed` 时，点击修改器的「清除潜伏感染与解除锁定」必须能准确解除 `demonBoundToBed` 与清空 `activeInfections`。

---

### Task 1: 动作风险评估引擎（`assets/risk-radar.js`）

**Files:**
- Create: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\risk-radar.js`
- Test: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\risk-radar.test.mjs`

**Interfaces:**
- Consumes: `a as PATHOGENS`, `n as ACTIONS` from `../assets/game-data-7ekVHjFI.js`
- Produces: `evaluateActionRisk({ actionId, partner, playerGender, locale })` returning:
  `{ level: "safe" | "minor" | "warn" | "danger" | "special", maxProb: number, combinedProb: number, pathogens: Array<{ id: string, name: string, prob: number, isMinor: boolean }>, specialNotes: string[], label: string }`

- [ ] **Step 1: Write the failing test**

Create `tests/risk-radar.test.mjs` covering:
1. Clean partner (`diseases: []`, no hazard `specialType`) -> `level: "safe"`, `maxProb: 0`, `pathogens: []`.
2. Partner with `HIV` + `GONORRHEA`:
   - `outercourse` (`fluid: 0, mucous: 0.02`) vs `vaginal_raw` (`fluid` high) shows accurate non-zero percentages matching `baseRiskByType * pairingFactor` (`F_M` penetrative `1.2`, `M_F` penetrative `0.85`).
3. `biohazard_host` with condom action (`vaginal_condom`) -> flags `special` / escalation warning note even when condom base risk is low.
4. `rented_doll` (`dollSanitized: true` -> safe; `dollSanitized: false` -> excludes `HIV`/`SYPHILIS` and uses doll risk table).
5. `UTI_CANDIDA`-only partner -> `level: "minor"` when risk > 0.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\risk-radar.test.mjs"`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `assets/risk-radar.js`.

- [ ] **Step 3: Implement minimal `assets/risk-radar.js`**

Implement `getPairingMultiplier(playerGender, partnerGender, action)`, `evaluateActionRisk({ actionId, partner, playerGender, locale })`, and bilingual formatting helpers cleanly importing `PATHOGENS` (`a`) and `ACTIONS` (`n`) from `./game-data-7ekVHjFI.js`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\risk-radar.test.mjs"`
Expected: PASS (all 5 test cases pass).

---

### Task 2: 防线修改器状态逻辑与独立组件（`assets/trainer-logic.js` + `assets/trainer-panel.js`）

**Files:**
- Create: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\trainer-logic.js`
- Create: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\trainer-panel.js`
- Test: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\trainer-logic.test.mjs`

**Interfaces:**
- Consumes: `./vendor-react-BgWCUZd2.js` (`r as React`, `j as jsxRuntime`), `./trainer-logic.js`
- Produces:
  - `applyTrainerPatch(state, patch)` in `assets/trainer-logic.js`
  - `TrainerPanel({ state, locale, onPatchState, onTap })` in `assets/trainer-panel.js`

- [ ] **Step 1: Write the failing test**

Create `tests/trainer-logic.test.mjs` covering:
1. Setting `urge` and `anxiety` clamps values to `0..100` and ignores `NaN` / `Infinity`.
2. `itemsDelta` adjusts `testkit`/`lights`/`coldShower`/`pep` without dropping below `0`; `refillItems: true` tops each item up to at least `5` (or `+5` if already >= 5? Clamp/floor cleanly: `Math.max(curr, 5)` or `+3` — specify `Math.max(curr, 5)` in test & implementation!).
3. `clearInfections: true` clears `activeInfections` to `[]`, resets `lastRiskyDayOffset`, `lastHivExposureDay`, `pepUsedForExposureDay` to `null`.
4. `unlockAll: true` clears `currentPartner.demonBoundToBed` (`false`) and clears lock flags on `activeRunEffect` (`lockClinic: false`), safely handling `currentPartner === null`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\trainer-logic.test.mjs"`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `assets/trainer-logic.js`.

- [ ] **Step 3: Implement `assets/trainer-logic.js` and `assets/trainer-panel.js`**

- Write `applyTrainerPatch(state, patch)` in `assets/trainer-logic.js`.
- Write `TrainerPanel` in `assets/trainer-panel.js`:
  - Collapsed button: `🛠️ 防线辅助修改器` / `🛠️ Defense Trainer` (independent toggle button, never disabled by meltdown/urge lock).
  - Expanded panel:
    - Urge range slider (`0–100`) + `归零` button
    - Anxiety range slider (`0–100`) + `归零` button
    - 4 items (`快检试纸`, `强光开灯`, `冰水澡`, `72h PEP`) showing current count + `+1` button + `一键补满 (≥5)` button
    - `清除已潜伏感染 & 解除锁死` button (showing active latent count badge)

- [ ] **Step 4: Run test and syntax check to verify**

Run: `node --test "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\trainer-logic.test.mjs"` and `node --check "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\trainer-panel.js"`
Expected: PASS, exit code 0.

---

### Task 3: 联动辨识与主应用挂接（`assets/partner-inspector.js` + `assets/index-BFEG1N3B.js`）

**Files:**
- Modify: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\partner-inspector.js`
- Modify: `C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\index-BFEG1N3B.js`

**Interfaces:**
- Consumes: `evaluateActionRisk` from `./risk-radar.js`, `TrainerPanel` from `./trainer-panel.js`, `applyTrainerPatch` from `./trainer-logic.js`
- Produces: Controlled `PartnerInspector` (`open`, `onToggle`), `ActionRiskBadge({ actionId, partner, playerGender, locale })`, and full wiring in `Vo` -> `po` -> `Ui` / `qi` / `uo`.

- [ ] **Step 1: Update `assets/partner-inspector.js`**

- Support optional controlled props `open` and `onToggle` on `PartnerInspector` (falling back to internal `useState` when uncontrolled).
- Export `ActionRiskBadge({ actionId, partner, playerGender, locale })` that calls `evaluateActionRisk` and renders a compact pill row inside each action card (green `安全 · 0%`, amber `菌群虚惊`, rose/orange `感染风险 XX% · 病原体1 / 病原体2`, plus special hazard hint if applicable).

- [ ] **Step 2: Wire `assets/index-BFEG1N3B.js`**

- Import `ActionRiskBadge` from `./partner-inspector.js`, `TrainerPanel` from `./trainer-panel.js`, and `applyTrainerPatch` from `./trainer-logic.js`.
- In `Vo`: pass `onPatchState: patch => b(prev => applyTrainerPatch(prev, patch))` to `po`.
- In `po`:
  - Add `onPatchState` prop.
  - Add `const [inspectorOpen, setInspectorOpen] = m.useState(!1);` and reset it whenever `B == null ? void 0 : B.id` changes.
  - Pass `inspectorOpen` & `onToggleInspector: () => setInspectorOpen(v => !v)` to both desktop & mobile `Ui` instances and to `uo` (`gt`).
  - Pass `onPatchState` to `qi` (for both desktop and mobile `kit` tab).
- In `Ui`: pass `open: inspectorOpen`, `onToggle: onToggleInspector` into `_MGInspector`.
- In `qi`: render `e.jsx(TrainerPanel, { state: t, locale: p_locale, onPatchState: ... , onTap: () => P.playSfx("tap") })` right below the `nt` defense-tools card inside a Fragment.
- In `uo`: accept `inspectorOpen` prop; when `inspectorOpen` is `true`, render `e.jsx(ActionRiskBadge, { actionId: T.actionId, partner: s, playerGender: t.config.playerGender, locale: x })` inside the action card content area.

- [ ] **Step 3: Syntax & unit verification**

Run:
- `node --check "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\partner-inspector.js"`
- `node --check "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\assets\index-BFEG1N3B.js"`
- `node --test "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\risk-radar.test.mjs" "C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main\tests\trainer-logic.test.mjs"`
Expected: All syntax checks and unit tests PASS with 0 errors.

- [ ] **Step 4: Live browser end-to-end verification**

- Ensure local HTTP server is running on `http://127.0.0.1:4173/`.
- Verify in browser:
  1. Independent `🛠️ 防线辅助修改器` panel opens/closes, adjusts Urge/Anxiety sliders & zero buttons (HUD updates immediately), tops up tools (`>= 5`), and triggers clear infections / unlock without errors.
  2. When `🔍 一键辨识：这人是否有问题` is collapsed, action cards show original UI with zero risk spoilers.
  3. When `🔍 一键辨识` is expanded, action cards immediately display `ActionRiskBadge` with pathogen names & risk percentages matching the active partner.
  4. Skipping to the next partner resets `inspectorOpen` to collapsed.
  5. Zero console errors and zero failed requests.
