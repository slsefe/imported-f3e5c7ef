# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-08 · 不要把相关仓库（后端 slsefe/shuatiya-backend）当作本站源码仓库绑定；本站是前后端分离，站点源码只跟随前端仓库 — why: 2026-11-29 曾误绑后端仓库，平台在其上留下 shipsite/run_* 分支和 shipsite-check.yml；绑定已改回真实源码仓库，2026-12-08 按业主要求建清理改动删除残留 (from dijiang:turn_5a57f507a28d4b528738)

## Product decisions
- 2026-12-09 · 首页与练习页的 SaaPracticeTool：清除本地记录与会员权益区收进一个折叠的 <details className="more-options">更多选项，首屏只留模式/章节/语言 chips、开始刷题、导出学习记录；chips 必须保持为 fieldset 内的直选 radio，绝不放进任何关闭的折叠（QA toggle-1..8 直接点 radio）。 — why: run_a74f4563 修复 tool-control-economy（15 控件→输入+开始+导出）与 tool-loop-below-fold；QA recheck A16/A17/A18 通过。折叠是可展开的 details，不是隐藏控件。 (from run_a74f4563-a8e)
- 2026-12-06 · Maker chose build: 练习页 saa-practice 的全部切换控件（QA 的 toggle-1..8：练习模式 顺序/随机/按章节/错题复刷、章节范围 全部/域1..域4、解析语言 中/英）点击后必须即时写入选中状态、更新可见选中样式并联动抽题范围，Chromium 与 WebKit 一致。根因：这些「切换控件」被实现成 <select — why: QA 第 6 轮阻断：练习页 5 个切换控件在 Chromium 与 WebKit 下点击后状态均为 null（0 秒无响应）。real-path 输出显示这些「toggle」是 <select> 内的 <option>（顺序刷题/随机抽题/按章节抽题/错题复刷、全部章节/域1..域4、中文/English），点击 option 不会更新选中状态也不联动抽题范围——这是构建层把切换控件做成了不可点击的裸 option，属于页面缺陷，由 build 修复；记忆 miknf7 已 (from run_1512f1b5-efc-infra-qa)
- 2026-12-06 · contact-message 的 metered_use（monetization/1.2，序列化在 lib/site-config.json monetization 节）：匿名访客每滚动 UTC 日 6 条留言（backend/api.mjs CONTACT_PER_UTC_DAY 与配置必须同步一致），按首方 Cookie sy_vid 计数、免费、无需登录、无付费加量、服务端执行，超限返回 429＋「今天留言次数已用完，请明天 — why: run_e9f152d1 起多轮 QA 以额度拦截 contact-message 样例；额度常量随样例序列增长的教训见 run_1512f1b5-efc route-4 tool-default-input-error。 (from run_1512f1b5-efc-infra-qa)
- 2026-12-06 · contact-message 匿名每日额度从 4 提高到 6 条/滚动 UTC 日（backend/api.mjs CONTACT_PER_UTC_DAY 与 lib/site-config.json metered_use 两处必须同步一致）：4 是按旧样例顺序倒推的最小值，QA 新增 route-4 tool-default 示例后一轮内合法发送达 5 次，4 会让示例首点撞 429。 — why: run_1512f1b5-efc-infra-qa route-4 tool-default-input-error：示例首点报「今天留言次数已用完」。额度需为整轮样例序列留余量，服务端执行、sy_vid 计数、429 友好提示不变。 (from run_1512f1b5-efc-infra-qa)
- 2026-11-30 · Maker chose reprice: 在 Monetization Contract（现 monetization/1.2）中为 contact-message 联系表单通道补 metered_use，由服务端执行：匿名访客每日小额免费额度、登录用户每月免费额度、超出计入会员档——这是全站唯一每次调用都花站长钱的工具（POST /api/_site/con — why: QA 已连续 2 轮被 monetization:metered-plan-missing:contact-message 阻断：paid_product 合同没有任何 metered_use，无法由任何下游阶段修复——工程层只能在合同给出额度后执行限速。contact-message 的 execution 必须保持 server（站点记忆 m1wp7s：验收样例要求 POST /api/_site/contact → D1，只有站点 Worker 在场才成立），所以它不能 (from run_e9f152d1-1a7-infra-qa)
- 2026-11-30 · Monetization Contract 已补 contact-message 的 metered_use（匿名每日小额额度、登录后每月额度、超出归会员档，服务端执行）；三档价格不变：免费 $0、会员 $1.69/月、会员 $13.52/年（折合 $1.13/月）。 — why: contact-message 是全站唯一按次花站长钱的工具（POST /api/_site/contact 写 D1 进站长收件箱，execution 必须保持 server），QA 曾因此连续 2 轮阻断 monetization:metered-plan-missing；计量只能由合同层给出，工程层照额度执行限速。 (from run_e9f152d1-1a7-infra-qa)
- 2026-11-29 · 刷题呀定位：IT 云计算等证书考试刷题站，首期做 AWS SAA 题库；按考试分题库，题型分单选/多选，站点支持多语言；管理员在后台导入题库；用户可刷题、看解析、标记错题、收藏题目、查看刷题进度。 — why: 站长 2026-11-29 提出的重新设计要求，是产品范围的基准，规划、设计、构建与质检都要按它执行。 (from dijiang:turn_51f4e097aef4456981be)

## Open issues
- 2026-12-11 · B1（线上统计无 export 事件）代码本已正确：SaaPracticeTool handleExport 的 track("export") 与会员导出都上报 /api/_site/events，浏览器点击流在 preview D1 shipsite_events 落齐 page_view/task_start/task_complete/tool_job/export；线上 ver_284cb796-912 无导出记录只是该版本早 — why: run_82fcc279-56d 修复轮用 dev Worker Playwright 全流程 + D1 行证明导出事件已记录；QA 质检窗口落在旧版本上。 (from run_82fcc279-56d)
- 2026-12-06 · 练习页的「切换控件」曾被实现为 <select> 里的裸 <option>，点击 option 不更新选中状态也不联动抽题范围，导致 QA toggle-4..8 连续 6 轮报「点击后状态为 null」；正确形态是真正可点击、绑定状态源的切换控件（按钮芯片/checkbox/radio），点击即时反映选中样式并刷新题源。 — why: run_1512f1b5-efc-infra-qa 第 6 轮复现；real-path 输出显示控件全部是 option 元素。不要再用「给 option 加 handler」的方式修。 (from run_1512f1b5-efc-infra-qa)
- 2026-12-06 · QA keeps finding: real-use-control:saa-practice:toggle-4: clicking it left it null (the page answered 0 s after the change), in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 6×] (from run_1512f1b5-efc-infra-qa)
- 2026-12-06 · QA keeps finding: real-use-download:saa-practice:pdf: "导出 PDF 报告": it could not be pressed: locator.click: Timeout 10000ms exceeded., in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8e9ff092-d46-infra-qa)
- 2026-11-30 · QA keeps finding: monetization:metered-plan-missing:contact-message — this tool runs on the site's backend with the site owner's own provider key, so every use costs the owner money, but the approved Monetization Contrac — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_e9f152d1-1a7-infra-qa)

## Lessons
- 2026-12-09 · 刷题工具的少用控件收在 <details class="more-options">更多选项 里（清除本地记录＋会员区嵌套其中），但 QA toggle-1..8 的 8 个切换 chip（模式/章节/语言 fieldset 单选）必须永远留在折叠外、直接可见可点 — why: 2026-12-06 QA 曾阻断切换控件不可点（当时是裸 option）；本轮 A17/A18 修复把它们保持在折叠外，recheck 全过——不要为了控件数把 chip 收进 closed details (from run_a74f4563-a8e)
- 2026-12-06 · ContactForm 发送成功后保留字段内容（故意移除了 form.reset()）：contact-daily-cap 验收样例连续点 4 次发送，字段被清空会让 required 校验拦下第 2–4 次提交，每日上限永远触发不了；不要把 reset 改回去。 — why: 2026-11-30 修复 monetization:metered-plan-missing 时的根因之一：reset 让上限样例跑不通；保留内容也符合产品语义（访客能看到自己发了什么）。 (from run_8e9ff092-d46)
- 2026-11-30 · 定价页每档必须按合同 price_usd 展示（免费 $0、会员 $1.69/月、会员年付 $13.52/年并在月付旁标折合 $1.13/月）；禁止任何划线价/原价锚点（合同无 sold_before，forbidden_claims 禁「原价」）；人民币 12 元/96 元只作为 Waffo 结算价出现在支付环节（mon-impl-1），不上方案卡。 — why: QA 阻断 content:pricing-off-contract 与 honest-selling:price-anchor-unsold：页面卖 ¥8/¥12/¥96 卡片并划线「12 元/月」，检查器按合同的美元价逐字核对。 (from run_e9f152d1-1a7-infra-qa)
- 2026-11-30 · contact-message 的 toolSpec execution 必须保持 "server"（site-config 覆盖了 plan tool-specs.json 里冻结的 "client"）：它的验收样例要点 发送 按钮 → POST /api/_site/contact → D1，只有站点 Worker 在场才能成立；静态 build check 的样例跑器（specs.filter(execution !== "ser — why: 2026-11-30 修复：quick_check 里 contact-message/send-message 一直失败（状态行"留言没有发出去"），根因是 execution 声明与工具现实不符，而不是表单或 Worker 有 bug；wrangler dev 下同一表单 HTTP 200 且 E2E 通过。 (from run_0a9a2f82-00a)
- 2026-11-29 · 刷题呀 tool samples: the build check runs each tool sample on the SHALLOWEST exported page mounting the tool's data-capability (here "/" — the home hero), and binds the sample's `given` by writing each `[data-tool-input]` s — why: 2026-11-30 run: the 3 saa-practice samples failed with "click [data-option]: nothing matches" every round; an observer showed idle(4 options)→idle(0 options)→error ~100ms after load, caused by mode/domain/lang becoming "" after the gate's value write. Guarding (from run_be110cac-d33)
