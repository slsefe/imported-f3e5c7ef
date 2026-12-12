"use client";

// AWS SAA-C03 练习卡 —— 本路由 ToolSpec（id "saa-practice"）的浏览器内实现：
// 题库、抽题、判定与学习记录全部来自 lib/practice/engine.ts（bank.json：每题带
// 难度、逐题官方文档链接与整理日期），与首页的「刷题进度」卡共用同一份
// localStorage 记录（shuatiya.saa.v1），每次变更后广播 "shuatiya:progress"。
// 「导出学习记录」在点击的瞬间把当前记录生成 JSON 文件（空记录也是合法 JSON），
// 不再依赖预先生成的 href。冲刺计划与 PDF/Excel 导出按 /api/auth/me 返回的
// 会员权益放行（后端契约：权益经会话校验）；免费访客看到如实的会员说明。
// task_start / task_complete / export 事件经 lib/track.ts 上报——首页
// 「本周完成 N 题」的计数只来自这些真实事件。判定结果一渲染，解析下方立即
// 出现结果时机（result）的强付费卡：入门价与 /pricing/ 会员年付完全一致，
// 卡片进入视口经 lib/track.ts 上报一次 paywall_shown（selling-funnel.v1
// 契约），每次页面加载只报一次。
// DOM 契约：根元素带 data-capability/data-operation，每个输入带 data-tool-input，
// 结果包在 data-tool-output 内，data-state 走 idle → success（无效提交为 error）。

import { useEffect, useRef, useState } from "react";
import {
  bank,
  BANK_TOTAL,
  DOMAIN_LABELS,
  applyAnswer,
  buildQueue,
  downloadRecords,
  grade,
  loadRecord,
  progressTotals,
  questionById,
  saveRecord,
  type PracticeMode,
  type PracticeQuestion,
  type PracticeRecord,
} from "../../lib/practice/engine";
import {
  countMemberExport,
  exportProgressPdf,
  exportProgressXlsx,
  fetchMemberEntitlements,
  memberExportUsedThisMonth,
  trackFirstPaidUse,
} from "../../lib/practice/memberExport";
import { buildSprintPlan, type SprintPlan } from "../../lib/practice/sprint";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { track } from "../../lib/track";

type Props = { language?: string };

type Verdict = { correct: boolean; correctIdx: number[] };

// 免费首发的导出额度：每月 20 次（与 ui-strings 的「每月 20 次」一致）。
const MEMBER_EXPORT_CAP = 20;

// 漏斗脚本（lib/shipsite-funnel.js）安装后的本次访问 ref：带上它，平台漏斗才能
// 把 paywall_shown 归到同一次访问。脚本未安装时省略该字段。
function funnelVisitRef(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const state = (window as unknown as { __shipsiteFunnel?: { ref?: string } }).__shipsiteFunnel;
  return state && typeof state.ref === "string" && state.ref !== "" ? state.ref : undefined;
}

// 付费按钮点击：cta_click(offer_id, variant, moment)，与 paywall_shown 同一事件
// 契约。按钮同时带 data-shipsite-cta/-moment/-offer/-variant 供漏斗脚本在捕获
// 阶段上报并装饰链接；这里的显式上报是脚本未安装页面上的兜底，与现有
// paywall_shown 的双通道约定一致。
function handleCtaClick(moment: string) {
  const props: Record<string, string | number | boolean> = {
    moment,
    offer_id: "vip",
    variant: "default",
  };
  const visitRef = funnelVisitRef();
  if (visitRef) props.ref = visitRef;
  track("cta_click", props);
}

const EMPTY_RECORD: PracticeRecord = {
  answered: {},
  wrong: [],
  fav: [],
  streak: { last: "", count: 0 },
};

export default function SaaPracticeTool({ language = "zh" }: Props) {
  const t = uiStringsFor(language);
  const [mode, setMode] = useState<PracticeMode>("sequential");
  const [domain, setDomain] = useState("all");
  const [lang, setLang] = useState<"zh" | "en">("zh");
  const [record, setRecord] = useState<PracticeRecord>(EMPTY_RECORD);
  const [queue, setQueue] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [phase, setPhase] = useState<"idle" | "working" | "success" | "error">("idle");
  // 会员区（冲刺计划 / PDF·Excel 导出）：unknown = 还没查过会话。
  const [memberState, setMemberState] = useState<"unknown" | "member" | "anon">("unknown");
  const [sprintDate, setSprintDate] = useState("");
  const [sprintPlan, setSprintPlan] = useState<SprintPlan | null>(null);
  const [sprintMsg, setSprintMsg] = useState("");
  const [sprintBusy, setSprintBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState<"" | "pdf" | "xlsx">("");
  const [exportMsg, setExportMsg] = useState("");
  const [exportUsed, setExportUsed] = useState(0);
  // 免费配额用尽：本月导出额度已用完。会员区此时呈现 quota_exhausted 时机的
  // 付费选择，替代常规升级提示——同一视口内只保留这一种付费选择。
  const [quotaExhausted, setQuotaExhausted] = useState(false);

  // 装载本地学习记录（与进度卡共用），损坏或不可用时从零开始，绝不假装有记录。
  // 导出额度同样来自本机记录：本月额度已用完的访客回来，会员区打开时直接
  // 呈现 quota_exhausted 时机的付费选择，不必等下一次点击被挡才出现。
  useEffect(() => {
    setRecord(loadRecord());
    const used = memberExportUsedThisMonth();
    setExportUsed(used);
    setQuotaExhausted(used >= MEMBER_EXPORT_CAP);
  }, []);

  // 转化漏斗「看到付费选择」：会员区这张升级卡进入视口时经 lib/track.ts 上报
  // paywall_shown，字段与 lib/shipsite-funnel.js 的事件契约一致——moment 取
  // data-shipsite-moment（匿名访客的升级提示为 upgrade_card，免费配额用尽后
  // 为 quota_exhausted）、offer_id=vip、variant 取 data-shipsite-variant（缺省
  // default），并带上漏斗本次访问的 ref。每个时机每次页面加载只报一次；权益
  // 未核实或已是会员时不标付费墙，折叠收起时元素不可见、不会上报。
  const memberZoneRef = useRef<HTMLDivElement | null>(null);
  const paywallMomentsRef = useRef<Set<string>>(new Set<string>());
  const paywallMoment = quotaExhausted ? "quota_exhausted" : memberState === "anon" ? "upgrade_card" : "";
  useEffect(() => {
    const el = memberZoneRef.current;
    if (!el || paywallMoment === "" || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const seen = paywallMomentsRef.current;
          if (seen.has(paywallMoment)) continue;
          seen.add(paywallMoment);
          const props: Record<string, string | number | boolean> = {
            moment: paywallMoment,
            offer_id: el.dataset.shipsiteOffer || "vip",
            variant: el.dataset.shipsiteVariant || "default",
          };
          const visitRef = funnelVisitRef();
          if (visitRef) props.ref = visitRef;
          track("paywall_shown", props);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [paywallMoment]);

  // 结果时机（result）的强付费卡：判定结果一渲染就贴在解析下方，正是访客
  // 刚感到价值的时刻。卡片进入视口时经 lib/track.ts 上报一次 paywall_shown
  // （moment=result、offer_id=vip、variant=default，带漏斗本次访问 ref），
  // 每次页面加载只报一次；权益已核实为会员的访客不标付费墙。卡片不带
  // data-shipsite-paywall，漏斗脚本就不会对同一时机再报一次——这里的显式
  // 上报本身走 selling-funnel.v1 的事件契约（脚本未安装的页面也照常记录）。
  const resultCardRef = useRef<HTMLElement | null>(null);
  const resultPaywallSeenRef = useRef(false);
  const resultPaywallVisible = verdict !== null && memberState !== "member";
  useEffect(() => {
    const el = resultCardRef.current;
    if (!el || !resultPaywallVisible || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (resultPaywallSeenRef.current) continue;
          resultPaywallSeenRef.current = true;
          const props: Record<string, string | number | boolean> = {
            moment: "result",
            offer_id: "vip",
            variant: "default",
          };
          const visitRef = funnelVisitRef();
          if (visitRef) props.ref = visitRef;
          track("paywall_shown", props);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [resultPaywallVisible]);

  function commit(next: PracticeRecord) {
    setRecord(next);
    saveRecord(next);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("shuatiya:progress"));
  }

  // 当前题：顺序/随机/章节/错题队列里游标指向的那道。
  const current: PracticeQuestion | null =
    queue.length > 0 && cursor < queue.length ? (questionById(queue[cursor]) ?? null) : null;

  const totals = progressTotals(record, BANK_TOTAL);
  const accuracy = totals.done > 0 ? Math.round((totals.correct / totals.done) * 100) : null;
  const bookmarked = current !== null && record.fav.includes(current.id);

  const modeOptions = [
    { value: "sequential", label: t.modeSequential },
    { value: "random", label: t.modeRandom },
    { value: "domain", label: t.modeDomain },
    { value: "wrong", label: t.modeWrong },
  ];
  const domainOptions = [
    { value: "all", label: t.domainAll },
    ...bank.domains.map((d) => ({ value: d.id, label: d.label })),
  ];
  const langOptions = [
    { value: "zh", label: t.langZh },
    { value: "en", label: t.langEn },
  ];

  function resetRange() {
    // 换模式或章节后，旧队列作废：下一次「开始刷题/下一题」按新范围重抽。
    setQueue([]);
    setCursor(0);
    setVerdict(null);
    setSelected([]);
    setPhase("idle");
  }

  function handleStart() {
    setError("");
    if (queue.length === 0) {
      const ids = buildQueue(mode, domain, record);
      if (ids.length === 0) {
        setVerdict(null);
        setSelected([]);
        setPhase("idle");
        setNotice(t.emptyWrong);
        return;
      }
      setQueue(ids);
      setCursor(0);
      track("task_start", { mode, domain });
    } else {
      const next = cursor + 1;
      if (next >= queue.length) {
        setCursor(0);
        setNotice(t.sessionDone);
      } else {
        setCursor(next);
        setNotice("");
      }
    }
    setVerdict(null);
    setSelected([]);
    setPhase("success");
  }

  function handleOption(idx: number) {
    if (current === null || verdict !== null) return;
    setError("");
    setSelected((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      return current.type === "multiple" ? [...prev, idx] : [idx];
    });
  }

  function handleSubmit() {
    if (current === null || verdict !== null) return;
    if (selected.length === 0) {
        setError(t.needOption);
        setPhase("error");
        track("task_error", { reason: "no_option_selected" });
        track("tool_job", { outcome: "error", reason: "no_option_selected" });
        return;
      }
    const g = grade(current, selected);
    const { record: next } = applyAnswer(record, current, selected);
    commit(next);
    setVerdict({ correct: g.correct, correctIdx: g.correctIdx });
    setError("");
    setPhase("success");
    track("task_complete", { question: current.id, correct: g.correct });
    track("tool_job", { outcome: "success", question: current.id });
  }

  function handleBookmark() {
    if (current === null) return;
    const fav = record.fav.includes(current.id)
      ? record.fav.filter((id) => id !== current.id)
      : [...record.fav, current.id];
    commit({ ...record, fav });
  }

  function handleExport() {
    // 点击的瞬间用当前记录生成文件：blob 下载同步发生，Chromium 与 WebKit
    // 都能在点击后立刻拿到 导出学习记录.json（空记录也是合法 JSON 文档）。
    downloadRecords(record);
    track("export", { format: "json", tool: "saa-practice" });
  }

  function handleClear() {
    commit({ answered: {}, wrong: [], fav: [], streak: { last: "", count: 0 } });
    setQueue([]);
    setCursor(0);
    setVerdict(null);
    setSelected([]);
    setSprintPlan(null);
    setNotice(t.clearDone);
    setPhase("idle");
  }

  function handleMemberToggle(open: boolean) {
    if (open && memberState === "unknown") {
      fetchMemberEntitlements()
        .then((ent) => setMemberState(ent && ent.export_per_month > 0 ? "member" : "anon"))
        .catch(() => setMemberState("anon"));
    }
  }

  async function handleSprint() {
    if (sprintDate === "" || sprintBusy) return;
    setSprintBusy(true);
    setSprintMsg(t.sprintChecking);
    const ent = await fetchMemberEntitlements();
    setSprintBusy(false);
    setMemberState(ent && ent.export_per_month > 0 ? "member" : "anon");
    if (!ent || !ent.sprint_plan) {
      setSprintMsg(t.sprintMemberOnly);
      setSprintPlan(null);
      return;
    }
    // 冲刺计划（刷题高级模式）是会员功能：付费用户首次调用时上报
    // first_paid_use，memberExport 的设备级去重保证只报一次。
    trackFirstPaidUse(ent.tier);
    setSprintMsg("");
    setSprintPlan(buildSprintPlan(sprintDate, progressTotals(record, BANK_TOTAL).remain));
  }

  async function runMemberExport(kind: "pdf" | "xlsx") {
    if (exportBusy !== "") return;
    setExportBusy(kind);
    setExportMsg(t.memberExportBusy);
    const ent = await fetchMemberEntitlements();
    const isMember = Boolean(ent && ent.export_per_month > 0);
    setMemberState(isMember ? "member" : "anon");
    // 免费首发阶段：登录与付费尚未开通，导出文件在访客设备上本地生成，
    // 无需登录即可使用；每月 20 次的额度人人执行（会员按服务端权益、
    // 匿名访客按同一额度的本地计数执行）。
    const monthlyCap = isMember && ent ? ent.export_per_month : MEMBER_EXPORT_CAP;
    const used = memberExportUsedThisMonth();
    setExportUsed(used);
    if (used >= monthlyCap) {
      setExportBusy("");
      setExportMsg(formatMessage(t.memberExportUsed, { used }));
      setQuotaExhausted(true);
      track("task_error", { reason: "export_quota_used" });
      return;
    }
    // 会员导出（PDF/Excel）是付费功能：付费用户（服务端权益已核实）首次调用时
    // 上报 first_paid_use，memberExport 的设备级去重保证只报一次。
    if (isMember && ent) trackFirstPaidUse(ent.tier);
    const result = kind === "pdf" ? await exportProgressPdf() : await exportProgressXlsx();
    setExportBusy("");
    if (result.ok) {
      countMemberExport();
      const nowUsed = memberExportUsedThisMonth();
      setExportUsed(nowUsed);
      setQuotaExhausted(nowUsed >= monthlyCap);
      setExportMsg(formatMessage(t.memberExportDone, { filename: result.filename }));
      track("export", { format: kind, tool: "saa-practice" });
    } else {
      setExportMsg(result.message);
      track("task_error", { reason: "export_failed" });
    }
  }

  return (
    <section
      aria-labelledby="saa-tool-title"
      className="rounded-panel border border-line bg-surface p-group text-foreground"
      data-capability="saa-practice"
      data-operation="tool-spec"
      data-state={phase}
    >
      <h2 className="text-heading font-bold" id="saa-tool-title">{t.toolTitle}</h2>
      <p className="mt-related text-sm text-muted">
        {formatMessage(t.bankMeta, { count: BANK_TOTAL })} · {t.progressLocalNote}
      </p>

      <div className="mt-group grid gap-related sm:grid-cols-3">
        {/* 模式 / 章节 / 语言是真正的单选组（radio chips），不再是 select 里的
            裸 option：QA 与访客点每个选项都能即时写入选中状态并联动抽题范围。 */}
        <fieldset className="chip-group" data-tool-input="mode" data-value={mode}>
          <legend className="field-label">{t.modeLabel}</legend>
          <div className="chip-row">
            {modeOptions.map((option) => (
              <label key={option.value} className="opt" data-selected={mode === option.value}>
                <input
                  type="radio"
                  name="saa-tool-mode"
                  value={option.value}
                  checked={mode === option.value}
                  onChange={() => {
                    setMode(option.value as PracticeMode);
                    resetRange();
                  }}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="chip-group" data-tool-input="domain" data-value={domain}>
          <legend className="field-label">{t.domainLabel}</legend>
          <div className="chip-row">
            {domainOptions.map((option) => (
              <label key={option.value} className="opt" data-selected={domain === option.value}>
                <input
                  type="radio"
                  name="saa-tool-domain"
                  value={option.value}
                  checked={domain === option.value}
                  onChange={() => {
                    setDomain(option.value);
                    resetRange();
                  }}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="chip-group" data-tool-input="lang" data-value={lang}>
          <legend className="field-label">{t.langLabel}</legend>
          <div className="chip-row">
            {langOptions.map((option) => (
              <label key={option.value} className="opt" data-selected={lang === option.value}>
                <input
                  type="radio"
                  name="saa-tool-lang"
                  value={option.value}
                  checked={lang === option.value}
                  onChange={() => setLang(option.value as "zh" | "en")}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="capability-actions mt-group flex flex-wrap items-center gap-related">
        <button
          className="btn-primary primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          data-jtbd-action="开始刷题"
          type="button"
          onClick={handleStart}
        >
          {current === null ? t.startPractice : t.nextQuestion}
        </button>
        <button className="quiet-link" type="button" data-export onClick={handleExport}>
          {t.exportRecords}
        </button>
      </div>

      {error !== "" ? (
        <p className="mt-related rounded-control border border-bad-line bg-bad-soft px-related py-related text-bad-ink" role="alert">
          {error}
        </p>
      ) : notice !== "" ? (
        <p className="form-status mt-related text-muted" role="status">{notice}</p>
      ) : null}

      <div className="mt-group" data-tool-output>
        {current === null ? (
          <p className="text-muted">{t.idleHint}</p>
        ) : (
          <article className="rounded-panel border border-line p-related" data-question-id={current.id}>
            <p className="text-sm text-muted">
              {DOMAIN_LABELS[current.domain] ?? current.domain} ·{" "}
              {current.type === "multiple"
                ? formatMessage(t.selectCountLabel, { n: current.answerKeys.length })
                : t.singleLabel}
              {" · "}{t.difficultyLabel}：{current.difficulty}
              {verdict === null && selected.length > 0 ? ` · ${formatMessage(t.selectedCount, { n: selected.length })}` : ""}
            </p>
            <h3 className="mt-related text-heading font-bold leading-snug">
              {lang === "zh" ? current.stemZh : current.stemEn}
            </h3>
            <div aria-label="本题选项" className="mt-group grid gap-related" role="group">
              {current.options.map((option, idx) => {
                const pressed = selected.includes(idx);
                return (
                  <button
                    key={option.key}
                    type="button"
                    data-option
                    aria-pressed={pressed}
                    disabled={verdict !== null}
                    onClick={() => handleOption(idx)}
                    className={`flex items-start gap-related rounded-control border px-related py-related text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      verdict !== null
                        ? verdict.correctIdx.includes(idx)
                          ? "border-ok-line bg-ok-soft text-ok-ink"
                          : pressed
                            ? "border-bad-line bg-bad-soft text-bad-ink"
                            : "border-line bg-surface text-muted"
                        : pressed
                          ? "border-accent bg-accent text-on-accent"
                          : "border-line bg-surface text-foreground hover:border-accent-line"
                    }`}
                  >
                    <span aria-hidden="true" className="font-bold">{option.key}</span>
                    <span>{lang === "zh" ? option.textZh : option.textEn}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-group flex flex-wrap items-center gap-related">
              {verdict === null ? (
                <button className="btn-primary" data-submit type="button" onClick={handleSubmit}>{t.submitAnswer}</button>
              ) : null}
              <button
                className="quiet-link"
                data-bookmark
                type="button"
                aria-pressed={bookmarked}
                onClick={handleBookmark}
              >
                {bookmarked ? t.bookmarked : t.bookmark}
              </button>
            </div>
            {verdict !== null ? (
              <div aria-live="polite" className="mt-group" data-verdict>
                <p
                  className={`inline-flex rounded-control border px-related py-1 font-bold ${
                    verdict.correct
                      ? "border-ok-line bg-ok-soft text-ok-ink"
                      : "border-bad-line bg-bad-soft text-bad-ink"
                  }`}
                >
                  {verdict.correct ? t.verdictCorrect : t.verdictWrong}
                </p>
                <p className="mt-related">
                  {t.correctAnswerLabel}：<strong>{verdict.correctIdx.map((i) => current.options[i]?.key).filter(Boolean).join("、")}</strong>
                  {current.type === "multiple" ? `（${formatMessage(t.selectCountLabel, { n: current.answerKeys.length })}）` : ""}
                </p>
                <p className="form-status mt-related text-muted" role="status">
                  {formatMessage(t.countedLine, { n: totals.done })}
                </p>
                <h4 className="mt-related text-heading font-bold">
                  {lang === "zh" ? t.analysisTitle : "Explanation"}
                </h4>
                <p className="mt-related" lang={lang === "en" ? "en" : undefined}>
                  {lang === "zh" ? current.explanationZh : current.explanationEn}
                </p>
                <p className="mt-related text-sm">
                  <span>{formatMessage(t.sourceLine, { date: current.updatedAt })}</span>
                  {" · "}
                  <a href={current.docUrl} rel="nofollow noopener" target="_blank">{t.officialDoc}</a>
                </p>
              </div>
            ) : null}
          </article>
        )}
      </div>

      {verdict !== null && memberState !== "member" ? (
        // 结果时机的强付费卡：结果一出来就贴在解析下方。只放 /pricing/ 会员
        // 年付的现有入门价（8 元/月，按年计费 96 元，省 33%——数字与定价页
        // 及 content/pricing.json 的年付报价完全一致，不改价），不编评价、
        // 用户数与退款承诺，也不放假倒计时。购买入口未开放，口径与定价页
        // 一致：即将开放，详情见 /pricing/。免费功能不受影响：卡片纯展示，
        // 不挡任何免费操作。
        <aside
          aria-label={t.planVip}
          className="result-paywall mt-group rounded-panel border border-line bg-surface p-related"
          data-shipsite-moment="result"
          ref={resultCardRef}
        >
          <div className="flex flex-wrap items-center gap-related">
            <h3 className="text-heading font-bold">{t.planVip}</h3>
            <span className="text-sm text-muted">{t.recommendTag}</span>
          </div>
          <p className="mt-related">
            <span className="text-heading font-bold">8</span>
            <span className="text-sm text-muted">元/月</span>
          </p>
          <p className="mt-related text-sm text-muted">
            {formatMessage(t.savePct, { pct: 33 })}，{formatMessage(t.billedYearly, { price: "96 元" })}
          </p>
          <ul className="mt-related grid gap-related text-sm">
            <li>{t.tierVip1}</li>
            <li>{t.tierVip2}</li>
            <li>{t.tierVip3}</li>
            <li>{t.tierVip4}</li>
          </ul>
          <p className="mt-related text-sm text-muted">
            <span aria-disabled="true">{t.planComingSoon}</span>
            {" · "}
            <a
              href="/pricing/"
              data-shipsite-cta="vip"
              data-shipsite-moment="result"
              data-shipsite-offer="vip"
              data-shipsite-variant="default"
              onClick={() => handleCtaClick("result")}
            >
              {t.planVip}
            </a>
          </p>
          <p className="mt-related text-sm text-muted">{t.comingSoonNote}</p>
        </aside>
      ) : null}

      {/* 更多选项：清除本地记录与会员权益收进同一个折叠，首屏只留输入、开始与导出。 */}
      <details className="more-options mt-group" onToggle={(event) => handleMemberToggle(event.currentTarget.open)}>
        <summary>{t.moreOptions}</summary>
        <button className="quiet-link more-clear" type="button" onClick={handleClear}>{t.clearRecords}</button>
        {/* 会员区：冲刺计划与 PDF/Excel 导出按 /api/auth/me 的权益放行，与清除记录
            收在同一个折叠里——不再嵌套第二层 details，首屏不因此多出一个控件。 */}
        <div
          className="member-grid mt-related grid gap-related sm:grid-cols-2"
          ref={memberZoneRef}
          data-shipsite-paywall={paywallMoment || undefined}
          data-shipsite-moment={paywallMoment || undefined}
          data-shipsite-offer={paywallMoment ? "vip" : undefined}
          data-shipsite-variant={paywallMoment ? "default" : undefined}
        >
          <div className="rounded-control border border-line px-related py-related">
            <h3 className="text-heading font-bold">{t.sprintHeading}</h3>
            <p className="text-sm text-muted">{t.sprintHint}</p>
            <div className="form-field mt-related">
              <label className="field-label" htmlFor="saa-sprint-date">{t.sprintDateLabel}</label>
              <input
                className="field-input"
                id="saa-sprint-date"
                type="date"
                data-tool-input="sprint-date"
                value={sprintDate}
                onChange={(event) => setSprintDate(event.target.value)}
              />
            </div>
            <div className="mt-related">
              <button className="toggle-btn" type="button" disabled={sprintBusy} onClick={handleSprint}>
                {sprintBusy ? t.sprintChecking : t.sprintBuild}
              </button>
            </div>
            {sprintMsg !== "" ? (
              <p className="form-status mt-related text-muted" role="status">
                {sprintMsg}
                {sprintMsg === t.sprintMemberOnly ? (
                  <>
                    {" "}
                    <a
                      href="/pricing/"
                      data-shipsite-cta="vip"
                      data-shipsite-moment="upgrade_card"
                      data-shipsite-offer="vip"
                      data-shipsite-variant="default"
                      onClick={() => handleCtaClick("upgrade_card")}
                    >
                      {t.planVip}
                    </a>
                  </>
                ) : null}
              </p>
            ) : null}
            {sprintPlan !== null ? (
              <div className="mt-related" data-sprint-plan>
                <p className="text-sm">{sprintPlan.note}</p>
                {sprintPlan.schedule.length > 0 ? (
                  <div className="table-scroll mt-related">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">{t.sprintDateHead}</th>
                          <th scope="col">{t.sprintQuotaHead}</th>
                          <th scope="col">{t.sprintLeftLabel}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sprintPlan.schedule.map((day) => (
                          <tr key={day.date}>
                            <td>{day.date}</td>
                            <td>{day.quota}</td>
                            <td>{day.questionsLeftAfter}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="rounded-control border border-line px-related py-related">
            <h3 className="text-heading font-bold">{t.memberExportHeading}</h3>
            <p className="text-sm text-muted">{t.memberExportNote}</p>
            <div className="mt-related flex flex-wrap gap-related">
              <button className="toggle-btn" type="button" disabled={exportBusy !== ""} onClick={() => runMemberExport("pdf")}>
                {exportBusy === "pdf" ? t.memberExportBusy : t.memberExportPdf}
              </button>
              <button className="toggle-btn" type="button" disabled={exportBusy !== ""} onClick={() => runMemberExport("xlsx")}>
                {exportBusy === "xlsx" ? t.memberExportBusy : t.memberExportXlsx}
              </button>
            </div>
            {exportUsed > 0 && !quotaExhausted ? (
              <p className="text-sm text-muted mt-related">{formatMessage(t.memberExportUsed, { used: exportUsed })}</p>
            ) : null}
            {quotaExhausted ? (
              // 免费配额用尽：本月 20 次已用完。这是 quota_exhausted 时机的付费
              // 选择——视口内唯一的付费墙，替代常规升级提示，复用会员页文案与
              // /pricing/ 入口，手机与桌面都按现有类正常堆叠。
              <div className="mt-related">
                <p className="form-status text-muted" role="status">{formatMessage(t.memberExportUsed, { used: exportUsed })}</p>
                <p className="form-status text-muted" role="status">{t.memberExportNeed}</p>
                  <a
                    className="quiet-link"
                    href="/pricing/"
                    data-shipsite-cta="vip"
                    data-shipsite-moment="quota_exhausted"
                    data-shipsite-offer="vip"
                    data-shipsite-variant="default"
                    onClick={() => handleCtaClick("quota_exhausted")}
                  >
                    {t.planVip}
                  </a>
              </div>
            ) : memberState === "anon" ? (
              <p className="form-status mt-related text-muted" role="status">{t.memberExportNeed}</p>
            ) : null}
            {exportMsg !== "" ? (
              <p className="form-status mt-related text-muted" role="status">{exportMsg}</p>
            ) : null}
          </div>
        </div>
      </details>

      <dl className="mt-group grid grid-cols-2 gap-related sm:grid-cols-4" data-tool-stats>
        <div className="rounded-control border border-line px-related py-related">
          <dt className="text-sm text-muted">{t.statsDone}</dt>
          <dd className="text-heading font-bold">{totals.done}</dd>
        </div>
        {accuracy !== null ? (
          <div className="rounded-control border border-line px-related py-related">
            <dt className="text-sm text-muted">{t.statsAccuracy}</dt>
            <dd className="text-heading font-bold">{accuracy}%</dd>
          </div>
        ) : null}
        <div className="rounded-control border border-line px-related py-related">
          <dt className="text-sm text-muted">{t.statsWrongBook}</dt>
          <dd className="text-heading font-bold">{totals.wrong}</dd>
        </div>
        <div className="rounded-control border border-line px-related py-related">
          <dt className="text-sm text-muted">{t.statsStreak}</dt>
          <dd className="text-heading font-bold">{totals.streakDays} {t.statsStreakUnit}</dd>
        </div>
      </dl>
    </section>
  );
}
