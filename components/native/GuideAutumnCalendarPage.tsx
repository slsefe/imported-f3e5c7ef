"use client";

// 秋招刷题指南页：正文来自 content/guide-autumn-calendar.json（含按考试日期
// 倒排的可执行日历表）。标题下方是冲刺计划入口——访客填考试日期与剩余题
// 量，lib/practice/sprint.ts 的 buildSprintPlan 就地把每日题量逐日倒排出
// 来，兑现日历最后一行「以冲刺计划为准」。
import { useState } from "react";

import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { buildSprintPlan, type SprintPlan } from "../../lib/practice/sprint";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, PageUpdated, SectionBlock } from "../site/Sections";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** 冲刺计划入口：填日期与剩余题量，逐日倒排每天要刷的题。 */
function SprintPanel({ language }: { language: string }) {
  const t = uiStringsFor(language);
  const [date, setDate] = useState("");
  const [remaining, setRemaining] = useState(300);
  const [plan, setPlan] = useState<SprintPlan | null>(null);

  const build = () => {
    if (!date) return;
    const left = Number.isFinite(remaining) && remaining > 0 ? Math.floor(remaining) : 0;
    setPlan(buildSprintPlan(date, left));
  };

  return (
    <section className="section" id="sprint" aria-labelledby="sprint-title">
      <h2 id="sprint-title">{t.sprintHeading}</h2>
      <p className="section-body">{t.sprintHint}</p>
      <div className="tool-controls">
        <div className="field">
          <label className="field-label" htmlFor="sprint-date">{t.sprintDateLabel}</label>
          <input
            id="sprint-date"
            className="field-input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="sprint-remaining">{t.progressRemain}题量</label>
          <input
            id="sprint-remaining"
            className="field-input"
            type="number"
            min={0}
            step={10}
            value={remaining}
            onChange={(e) => setRemaining(Number(e.target.value))}
          />
        </div>
        <div className="capability-actions">
          <button type="button" className="btn-primary" onClick={build} disabled={!date}>
            {t.sprintBuild}
          </button>
        </div>
      </div>
      {plan ? (
        <div className="tool-output">
          <p className="meter-line">{plan.note}</p>
          {plan.schedule.length > 0 ? (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{t.sprintDateHead}</th>
                    <th scope="col">{t.sprintQuotaHead}</th>
                    <th scope="col">{t.sprintLeftLabel}</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.schedule.map((d) => (
                    <tr key={d.date}>
                      <td>{d.date}（{d.label}）</td>
                      <td className="num">{d.quota}</td>
                      <td className="num">{d.questionsLeftAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {plan.feasible && plan.schedule.length > 0 ? (
            <p className="strip-note">
              {formatMessage(t.sprintFeasibleNote, {
                start: plan.schedule[0].date,
                end: plan.interviewDate,
                days: plan.daysLeft,
                per: plan.perDay,
              })}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export default function GuideAutumnCalendarPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  const language = config.language ?? "zh";
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page">
        <div className="container">
          <h1 className="display">{content.h1}</h1>
          <SprintPanel language={language} />
          <article className="page-article">
            {content.ctas.length > 0 ? (
              <div className="cta-row">
                {content.ctas.map((c) => (
                  <a key={c.href} className={c.primary ? "btn-primary" : "quiet-link"} href={c.href}>
                    {c.label}
                  </a>
                ))}
              </div>
            ) : null}
            {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
            {content.sections.map((section) => (
              <SectionBlock key={section.id} section={section} />
            ))}
            {content.faq && content.faq.length > 0 ? (
              <section className="section" aria-labelledby="guide-autumn-faq-title">
                <h2 id="guide-autumn-faq-title">{t.faqTitle}</h2>
                <FaqList items={content.faq} titleId="guide-autumn-faq" />
              </section>
            ) : null}
            {content.updated ? <PageUpdated date={content.updated} /> : null}
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
