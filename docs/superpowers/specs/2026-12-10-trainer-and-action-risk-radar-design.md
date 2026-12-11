# 设计文档：防线辅助修改器与动作风险透视（1A · 2A · 3A）

- **日期**：2026-12-10
- **项目目录**：`C:\Users\Administrator\Downloads\midnight-gamble-main\midnight-gamble-main`
- **需求来源**：基于用户确认的 `1.A / 2.A / 3.A` 方案

---

## 1. 目的与范围

在现有静态构建版《月抛模拟器 2.0》（`Midnight Gamble 2.0`）的约会主界面中新增两项独立可控的辅助功能：

1. **防线辅助 / 数值修改器面板（Trainer Panel）**：
   - 独立可折叠入口按钮，位于约会工具/防线区域或对象卡片旁（与「一键辨识」入口分离）。
   - 提供实时修改当前游戏核心状态的能力：
     - **欲望值（Urge）**：`0–100` 滑块调节 + 一键清零按钮。
     - **焦虑值（Anxiety）**：`0–100` 滑块调节 + 一键清零按钮。
     - **随身道具补充**：4 种道具（七联快检 `testkit`、强光开灯 `lights`、冰水澡 `coldShower`、72h PEP `pep`）一键全部补充或单项 `+1` / 补满。
     - **异常状态清理**：一键清除当前玩家身上已潜伏的感染记录（`activeInfections`），并解除当前对象身上的深渊床架锁定（`demonBoundToBed`）等高欲/熔断封锁。
2. **动作风险透视（Action Risk Radar）**：
   - **与「一键辨识」联动**：仅当用户点击展开「🔍 一键辨识：这人是否有问题」时，右侧每个亲密动作卡片才叠加显示针对**当前对象**的真实暴露风险评估；收起辨识面板时恢复原版盲盒展示，不透漏剧透信息。
   - 每个动作卡片上展示：针对当前对象真实携带的病原体（`partner.diseases`），结合游戏既有传播概率公式计算的**单次暴露感染概率**及**可能中招的病原体标签**（若当前对象无相关病原体或该动作对所有已携带病原体传播率为 0，则明确标示「安全 · 无传染风险」）。

---

## 2. 约束与原则

1. **运行环境约束**：本项目为 Vite 编译后的纯静态前端产物（`index.html` + `assets/*.js`），无独立源码构建链路与包管理器编译步骤，修改必须直接兼容浏览器原生 ES Module 运行。
2. **模块化隔离**：新增 UI 与计算逻辑应尽量放在独立可读模块（如 `assets/partner-inspector.js` 与新增 `assets/trainer-panel.js`），在 `assets/index-BFEG1N3B.js` 中仅保留最小化挂接点（状态同步、props 传递与渲染插入）。
3. **无副作用与可恢复**：
   - 动作风险透视纯只读计算，不得修改游戏实际随机数序列或触发真实结算。
   - 收起「一键辨识」后，动作卡片必须立即恢复原状。
   - 「一键辨识」与「防线修改器」保持为两个独立按钮，互相不阻塞（即使处于高欲 100% 锁死、惊恐盲选或双维熔断，依然允许展开修改器解锁）。
4. **双语支持**：同时支持 `zh` 与 `en` 界面语言切换。

---

## 3. 架构、组件与数据流

### 3.1 架构与模块划分

1. `assets/partner-inspector.js`（已有，扩展）：
   - 保持现有的 `PartnerInspector` 组件，负责控制「一键辨识」展开/收起。
   - 新增/导出动作风险评估辅助函数 `evaluateActionRisk({ actionId, partner, difficulty, specialType, locale })`，依据游戏原本的 `actions` 风险矩阵（`baseRiskByType`）、病原体 `riskType`、对象 `diseases` 及特殊体质/熔断/加赛倍率，计算出每个动作卡片对应的风险等级、最高/综合感染率与具体病原体清单。
2. `assets/trainer-panel.js`（新建）：
   - 导出 `TrainerPanel` 组件，接收当前游戏状态快照（`urge`, `anxiety`, `items`, `activeInfections`, `currentPartner`）与统一状态更新回调（`onPatchState`）。
   - 提供：折叠/展开按钮、欲望/焦虑滑块与清零按钮、4 项道具 `+1` / 一键补满、清除当前潜伏感染 & 解除床架封锁按钮。
3. `assets/index-BFEG1N3B.js`（最小化挂接）：
   - 在主游戏状态组件中：
     - 维护 `inspectorOpen` 布尔状态（随 `currentPartner.id` 切换自动重置为 `false`），传入 `Ui`（及 `PartnerInspector`）与动作列表组件。
     - 提供安全的 `onPatchState`（或具体修改回调），通过 React `setState` 原子更新 `urge`、`anxiety`、`items`、`activeInfections`、`currentPartner.demonBoundToBed`（并合理钳位 `0–100` 及非负整数）。
     - 在动作卡片渲染处，当 `inspectorOpen === true` 时渲染风险透视角标/标签行。
     - 在防线工具区或卡片下方渲染独立的 `TrainerPanel`。

### 3.2 数据流

```text
[主游戏状态 state (urge, anxiety, items, activeInfections, currentPartner)]
   │
   ├──(inspectorOpen state)──> PartnerInspector (一键辨识开关)
   │                              └── 展开时联动 -> ActionCards (调用 evaluateActionRisk)
   │
   └──(onPatchState callback)──> TrainerPanel (独立折叠面板)
                                  └── 用户拖拽滑块 / 点击按钮 -> 钳位校验 -> React setState 实时刷新 HUD 与锁死状态
```

---

## 4. 错误处理与边界情况

1. **数值越界防护**：`urge` 与 `anxiety` 严格钳位在 `[0, 100]` 整数区间；道具数量保持 `>= 0` 整数；避免 `NaN` 写入状态。
2. **对象切换重置**：切换至下一位约会对象（`partner.id` 变化）时，`inspectorOpen` 自动收起，防止上一位对象的透视状态残留。
3. **非约会阶段保护**：当 `currentPartner` 为空（如在首页或医院结算页）时，动作透视不计算，修改器仅在 `scene === "game"` 下挂载。
4. **特殊状态覆盖**：若对象无 `diseases` 但为 `biohazard_host` / `hell_succubus` / `sex_addict` / 未消毒 `rented_doll`，动作透视仍需提示特殊隐患（如无套强制升级或强制加赛风险），避免误导玩家「绝对安全」。

---

## 5. 测试与验证策略

1. **语法与模块校验**：
   - 使用 `node --check` 检查所有新建与修改的 `.js` 文件，确保 ES Module 语法无误。
   - 如提取纯函数计算模块（如 `evaluateActionRisk` 与状态钳位逻辑），编写 Node.js 单元测试脚本（TDD 先行）验证核心边界用例（健康对象、多病原体对象、无套 vs 戴套、特殊体质、数值钳位）。
2. **浏览器端到端实机验证**：
   - 启动本地静态 HTTP 服务，在无头浏览器中打开 `http://127.0.0.1:4173/` 并检查控制台零报错、零资源加载失败：
     - 验证修改器按钮独立存在、可展开/折叠，滑块与清零能实时改变 HUD 欲望/焦虑显示，补满道具可增加数量，清感染/解锁可正常生效。
     - 验证「一键辨识」收起时动作卡片保持原样；展开时动作卡片出现风险概率与病原体标注，并随真实对象状态变化；切下一位对象时自动收起。
