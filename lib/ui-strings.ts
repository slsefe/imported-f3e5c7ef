// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToContent: "跳到主要内容",
  navLabel: "站点导航",
  // practice tool
  bankMeta: "题库 {count} 题",
  startPractice: "开始刷题",
  restartPractice: "重新抽题",
  submitAnswer: "提交答案",
  pickOptionFirst: "先选一个选项",
  nextQuestion: "下一题",
  prevQuestion: "上一题",
  bookmark: "收藏",
  bookmarked: "已收藏",
  exportRecords: "导出学习记录",
  exportHint: "把本机保存的学习记录下载成 JSON 文件",
  toolTitle: "SAA 刷题卡",
  bookmarkAdd: "收藏",
  bookmarkRemove: "取消收藏",
  analysisTitle: "解析",
  verdictCorrect: "回答正确",
  verdictWrong: "回答错误",
  correctAnswerLabel: "正确答案",
  yourAnswerLabel: "你的答案",
  selectCountLabel: "应选 {n} 项",
  singleLabel: "单选",
  multiLabel: "多选",
  officialDoc: "查看官方文档",
  sourceLine: "依据 AWS 官方文档整理，更新于 {date}",
  questionOf: "第 {i} / {n} 题",
  modeLabel: "练习模式",
  domainLabel: "章节范围",
  langLabel: "解析语言",
  modeSequential: "顺序刷题",
  modeRandom: "随机抽题",
  modeDomain: "按章节抽题",
  modeWrong: "错题复刷",
  domainAll: "全部章节",
  langZh: "中文解析",
  langEn: "English",
  domainHint: "选「按章节抽题」时生效",
  idleHint: "点「开始刷题」出第一题：作答、判定、解析、错题本都在这一张卡里完成。",
  emptyWrong: "错题本还是空的——先去刷几题，答错的题会自动收进来。",
  sessionDone: "这一组题目刷完了。换一种抽题方式再开始，或先把学习记录导出留档。",
  needOption: "请先选择一个选项，再提交判定。",
  loadFailed: "题目暂时没有加载出来。刷新页面或稍后再试；已答题目与进度都保存在本地，不会丢失。",
  gridJump: "第 {n} 题：{state}",
  stateOk: "已答对",
  stateWrong: "已答错",
  stateTodo: "未作答",
  queueLabel: "本组题目",
  difficultyLabel: "难度",
  sourceLabel: "来源",
  countedLine: "已计入：累计作答 {n} 次",
  // tool stats bar
  statsDone: "已完成题数",
  statsAccuracy: "正确率",
  statsWrongBook: "错题本",
  statsStreak: "连续打卡",
  statsStreakUnit: "天",
  // progress capsule
  progressTitle: "刷题进度",
  progressLocalNote: "记录保存在这台设备的浏览器里，随时回来都接着刷。",
  progressMeterLabel: "已完成 {pct}%（{done} / {total} 题）",
  progressCorrect: "答对",
  progressDone: "已完成",
  progressRemain: "剩余",
  progressStreak: "连续打卡",
  progressStreakUnit: "天",
  progressWrong: "错题",
  progressFav: "收藏",
  weekCount: "本周完成 {n} 题",
  weekNote: "计数来自站内真实作答记录",
  // member zone (sprint plan + PDF/Excel export, entitlement-gated)
  memberZoneSummary: "会员功能：冲刺计划 · PDF / Excel 导出",
  sprintHeading: "冲刺计划",
  sprintHint: "填入面试日期，把剩余题量按日倒排到考前一天。",
  sprintDateLabel: "面试日期",
  sprintBuild: "生成冲刺计划",
  sprintChecking: "正在核对会员权益…",
  sprintMemberOnly: "冲刺计划是会员权益：购买入口开放后，填入面试日期即可按日倒排剩余题量。",
  sprintPerDayLabel: "每天题量",
  sprintDateHead: "日期",
  sprintQuotaHead: "当天要刷",
  sprintLeftLabel: "完成后剩",
  sprintFeasibleNote: "从 {start} 到 {end} 共 {days} 天，每天 {per} 题。",
  sprintInfeasibleNote: "距面试不足 {days} 天，剩余题量排不完：优先刷错题本和薄弱章节。",
  memberExportHeading: "会员导出（PDF / Excel）",
  memberExportNote: "每月 20 次进度与错题清单导出，文件在你自己的设备上生成。",
  memberExportPdf: "导出 PDF 报告",
  memberExportXlsx: "导出 Excel 表格",
  memberExportNeed: "导出无需登录：文件在你的设备上直接生成；登录开通后，导出额度将跟随会员套餐（每月 20 次）。",
  contactExample: "填入示例留言",
  memberExportUsed: "本月已用 {used} / 20 次",
  memberExportBusy: "正在生成文件…",
  memberExportDone: "已生成 {filename}",
  selectedCount: "已选 {n} 项",
  clearDone: "本地学习记录已清除：进度、错题与收藏都已归零。",
  clearRecords: "清除本地记录",
  // contact form
  contactEmail: "你的邮箱",
  contactMessage: "想说的话",
  contactEmailPlaceholder: "you@example.com",
  contactMessagePlaceholder: "写明考试、题目编号和你的预期",
  contactSend: "发送留言",
  contactSending: "正在发送…",
  contactOk: "已收到你的留言，站长会逐条查看。",
  contactFail: "留言没有发出去，请稍后重试。",
  contactQuota: "今天的留言次数（3 条）已用完，欢迎明天再来。",
  // pricing
  billingMonthly: "月付",
  billingAnnual: "年付",
  planComingSoon: "购买入口即将开放",
  planFree: "免费",
  planVip: "会员",
  savePct: "省 {pct}%",
  perMonth: "/月",
  perYear: "/年",
  billedYearly: "按年计费 {price}",
  monthlyNoLock: "无长期承诺，随时停用",
  bankAsideTitle: "题库构成",
  bankAsideDomain: "考试域",
  bankAsideCount: "题量",
  bankAsideNote:
    "首期题库 {total} 题：单选 {single} 题、多选 {multi} 题，多选需选齐全部正确项；各域题量按官方考试大纲分配。",
  monthlyEquivalent: "折合 {price}/月",
  planFreeNote: "免登录，打开就能刷",
  recommendTag: "推荐",
  planFreeCta: "先免费开始刷题",
  billingLabel: "计费周期",
  comingSoonNote: "购买入口开放后，本页第一时间更新。",
  tierFree1: "全部题库与解析，判定在本机完成",
  tierFree2: "进度、错题本、收藏保存在本地",
  tierFree3: "学习记录 JSON 随时导出，不限次",
  tierVip1: "包含全部免费权益",
  tierVip2: "云端同步，最多 3 台设备进度一致",
  tierVip3: "冲刺计划：填入面试日期，按日倒排剩余题量",
  tierVip4: "每月 20 次进度与错题清单导出（PDF/Excel）",
  tierVip5: "自动备份，换机不丢",
  faqTitle: "常见问题",
  galleryLabel: "备考日常",
  // the fold for rarely used tool controls + homepage closing section
  moreOptions: "更多选项",
  closingTitle: "现在就开始",
  closingLine: "题库和打法都讲完了——卡片就在上面，选好模式就地开刷。",
  closingAction: "开始刷题",
  // legal pages
  lastUpdated: "最后更新",
  backToPractice: "回去刷题",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
