"use client";

// AWS SAA-C03 练习卡 —— 本路由 ToolSpec（id "saa-practice"）的浏览器内实现：
// 题库、抽题、判定与学习记录全部来自 lib/practice/engine.ts（bank.json：每题带
// 难度、逐题官方文档链接与整理日期），与首页的「刷题进度」卡共用同一份
// localStorage 记录（shuatiya.saa.v1），每次变更后广播 "shuatiya:progress"。
//
// 这一页不设付费墙：卡片里只有抽题、作答、判定、中英双语解析、错题本与
// 连续打卡——没有价格、会员区或升级提示，也不引用会员导出的模块。判错的题经
// engine 的 submitAndSave 收进错题本、并计入当天的连续打卡；结果一出来就把
// 这两本账的现状写在判定下方，并把访客送回「错题复刷」。
//
// DOM 契约：根元素带 data-capability/data-operation，每个输入带 data-tool-input，
// 结果包在 data-tool-output 内，data-state 走 idle → success（无效提交为 error）。

import { useEffect, useState } from "react";
import {
  BANK_TOTAL,
  DOMAIN_LABELS,
  bank,
  buildQueue,
  downloadRecords,
  loadRecord,
  progressTotals,
  questionById,
  saveRecord,
  submitAndSave,
  type PracticeMode,
  type PracticeQuestion,
  type PracticeRecord,
} from "../../lib/practice/engine";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { track } from "../../lib/track";

type Props = { language?: string };

type Verdict = { correct: boolean; correctIdx: number[] };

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
  const [phase, setPhase] = useState<"idle" | "success" | "error">("idle");

  // 装载本地学习记录（与进度卡共用），损坏或不可用时从零开始，绝不假装有记录。
  useEffect(() => {
    setRecord(loadRecord());
  }, []);

  function commit(next: PracticeRecord) {
    setRecord(next);
    saveRecord(next);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("shuatiya:progress"));
  }

  // 当前题：顺序/随机/章节/错题队列里游标指向的那道。
  const current: PracticeQuestion | null =
    queue.length > 0 && cursor < queue.length ? questionById(queue[cursor]) ?? null : null;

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
        setNotice(mode === "wrong" ? t.emptyWrong : t.sessionDone);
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
    // submitAndSave 同时完成判定、落盘与 "shuatiya:progress" 广播：
    // 答错进错题本、当天打卡推进一天，进度卡与下面的两本账立刻同步。
    const result = submitAndSave(record, current, selected);
    setRecord(result.record);
    setVerdict({ correct: result.correct, correctIdx: result.correctIdx });
    setError("");
    setPhase("success");
    track("task_complete", { question: current.id, correct: result.correct });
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
    // 点击的瞬间用当前记录生成文件：空记录也是一份合法 JSON。
    downloadRecords(record);
    track("export", { format: "json", tool: "saa-practice" });
  }

  function handleClear() {
    commit({ answered: {}, wrong: [], fav: [], streak: { last: "", count: 0 } });
    setQueue([]);
    setCursor(0);
    setVerdict(null);
    setSelected([]);
    setNotice(t.clearDone);
    setPhase("idle");
  }

  // 判定下方的「错题复刷」：把出题范围切到错题本，下一次开始就只抽错题。
  function handleWrongBook() {
    setMode("wrong");
    setDomain("all");
    setQueue([]);
    setCursor(0);
    setVerdict(null);
    setSelected([]);
    setNotice(record.wrong.length === 0 ? t.emptyWrong : "");
    setPhase("idle");
  }

  return (
    <section
      aria-labelledby="saa-tool-title"
      className="tool-card"
      id="tool"
      data-capability="saa-practice"
      data-operation="tool-spec"
      data-state={phase}
    >
      <div className="tool-topbar">
        <h2 id="saa-tool-title">{t.toolTitle}</h2>
        <div className="tool-tags">
          <span className="chip chip-accent">{formatMessage(t.bankMeta, { count: BANK_TOTAL })}</span>
          <span className="chip">{t.progressLocalNote}</span>
        </div>
      </div>

      <div className="tool-controls">
        {/* 模式 / 章节 / 语言是真正的单选组（radio chips），点每个选项都能即时
            写入选中状态并联动抽题范围。 */}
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

      <div className="capability-actions">
        <button className="btn-primary" data-jtbd-action="开始刷题" type="button" onClick={handleStart}>
          {current === null ? t.startPractice : t.nextQuestion}
        </button>
        <button className="quiet-link" data-export type="button" onClick={handleExport}>
          {t.exportRecords}
        </button>
      </div>

      {error !== "" ? (
        <p className="tool-error" role="alert">{error}</p>
      ) : notice !== "" ? (
        <p className="form-status" role="status">{notice}</p>
      ) : null}

      <div className="tool-output" data-tool-output>
        {current === null ? (
          <p className="idle-hint">{t.idleHint}</p>
        ) : (
          <article data-question-id={current.id}>
            <div className="q-head">
              <span className="q-count">{formatMessage(t.questionOf, { i: cursor + 1, n: queue.length })}</span>
              <span className="chip">{DOMAIN_LABELS[current.domain] ?? current.domain}</span>
              <span className="chip">
                {current.type === "multiple"
                  ? formatMessage(t.selectCountLabel, { n: current.answerKeys.length })
                  : t.singleLabel}
              </span>
              <span className="chip">{t.difficultyLabel}：{current.difficulty}</span>
              <button
                className="bookmark-btn"
                data-bookmark
                type="button"
                aria-pressed={bookmarked}
                onClick={handleBookmark}
              >
                {bookmarked ? t.bookmarked : t.bookmark}
              </button>
            </div>
            <p className="q-stem" lang={lang === "zh" ? "zh-Hans" : "en"}>
              {lang === "zh" ? current.stemZh : current.stemEn}
            </p>
            <p className="q-stem-en" lang={lang === "zh" ? "en" : "zh-Hans"}>
              {lang === "zh" ? current.stemEn : current.stemZh}
            </p>
            <div className="saa-options">
              {current.options.map((option, idx) => {
                const picked = selected.includes(idx);
                const isAnswer = verdict !== null && verdict.correctIdx.includes(idx);
                const state =
                  verdict !== null
                    ? isAnswer
                      ? " is-correct"
                      : picked
                        ? " is-wrong"
                        : ""
                    : picked
                      ? " is-picked"
                      : "";
                return (
                  <button
                    key={option.key}
                    type="button"
                    data-option
                    aria-pressed={picked}
                    disabled={verdict !== null}
                    onClick={() => handleOption(idx)}
                    className={`saa-opt${state}`}
                  >
                    <span className="saa-opt-key" aria-hidden="true">{option.key}</span>
                    <span>
                      {lang === "zh" ? option.textZh : option.textEn}
                      <span className="opt-en">{lang === "zh" ? option.textEn : option.textZh}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {verdict === null ? (
              <div className="q-actions">
                <button className="btn-primary" data-submit type="button" onClick={handleSubmit}>
                  {t.submitAnswer}
                </button>
                {selected.length > 0 ? (
                  <span className="small">{formatMessage(t.selectedCount, { n: selected.length })}</span>
                ) : null}
              </div>
            ) : null}
            {verdict !== null ? (
              <div aria-live="polite" className="verdict" data-verdict>
                <p className={`verdict-band ${verdict.correct ? "verdict-ok" : "verdict-bad"}`}>
                  <span>{verdict.correct ? t.verdictCorrect : t.verdictWrong}</span>
                  <span className="verdict-detail">
                    {t.yourAnswerLabel}：
                    {selected.map((i) => current.options[i]?.key).filter(Boolean).join("、") || "—"}
                  </span>
                  <span className="verdict-detail">
                    {t.correctAnswerLabel}：
                    {verdict.correctIdx.map((i) => current.options[i]?.key).filter(Boolean).join("、")}
                  </span>
                </p>
                <div className="saa-result-links">
                  <p className="saa-streak-line" data-wrong-book={totals.wrong} data-streak={totals.streakDays}>
                    {t.statsWrongBook}：<strong>{totals.wrong}</strong>
                    {" · "}
                    {t.statsStreak}：
                    <strong className="saa-streak-num">{totals.streakDays} {t.statsStreakUnit}</strong>
                  </p>
                  <button className="btn-ghost" type="button" onClick={handleWrongBook}>
                    {t.modeWrong}
                  </button>
                </div>
                <p className="form-status" role="status">
                  {formatMessage(t.countedLine, { n: totals.done })}
                </p>
                <div className="analysis">
                  <p className="analysis-title">{t.analysisTitle}</p>
                  <p className="analysis-text" lang={lang === "zh" ? "zh-Hans" : "en"}>
                    {lang === "zh" ? current.explanationZh : current.explanationEn}
                  </p>
                  <p className="analysis-en" lang={lang === "zh" ? "en" : "zh-Hans"}>
                    {lang === "zh" ? current.explanationEn : current.explanationZh}
                  </p>
                  <p className="source-line">
                    {formatMessage(t.sourceLine, { date: current.updatedAt })}
                    {" · "}
                    <a href={current.docUrl} rel="nofollow noopener" target="_blank">{t.officialDoc}</a>
                  </p>
                </div>
              </div>
            ) : null}
          </article>
        )}
      </div>

      <details className="more-options">
        <summary>{t.moreOptions}</summary>
        <div className="more-clear">
          <button className="quiet-link" type="button" onClick={handleClear}>{t.clearRecords}</button>
        </div>
      </details>

      <dl className="stat-row" data-tool-stats>
        <div className="stat">
          <dt className="stat-label">{t.statsDone}</dt>
          <dd className="stat-num">{totals.done}</dd>
        </div>
        {accuracy !== null ? (
          <div className="stat">
            <dt className="stat-label">{t.statsAccuracy}</dt>
            <dd className="stat-num">{accuracy}%</dd>
          </div>
        ) : null}
        <div className="stat">
          <dt className="stat-label">{t.statsWrongBook}</dt>
          <dd className="stat-num">{totals.wrong}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">{t.statsStreak}</dt>
          <dd className="stat-num">{totals.streakDays} {t.statsStreakUnit}</dd>
        </div>
      </dl>
    </section>
  );
}
