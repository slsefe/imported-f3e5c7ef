"use client";

import { useCallback, useEffect, useState } from "react";
import { BANK_TOTAL, loadRecord, progressTotals } from "../../lib/practice/engine";
import { formatMessage, uiStringsFor, type UiStrings } from "../../lib/ui-strings";

/**
 * The progress capsule beside the hero: completion meter, the local counters
 * (done / remain / streak / wrong / bookmarks / correct) and the site's real
 * weekly counter 「本周完成 N 题」 — N comes from /api/stats/week, which counts
 * only task_complete events actually recorded in the site's D1, never a made
 * number. Reads the same localStorage record as the practice card and
 * refreshes on its "shuatiya:progress" event.
 */
export function SaaProgress({ language, strings }: { language?: string; strings?: UiStrings }) {
  const t = strings ?? uiStringsFor(language ?? "zh");
  const [totals, setTotals] = useState(() => ({
    done: 0,
    remain: BANK_TOTAL,
    streakDays: 0,
    wrong: 0,
    fav: 0,
    correct: 0,
  }));
  const [week, setWeek] = useState<number | null>(null);

  const refresh = useCallback(() => {
    const p = progressTotals(loadRecord(), BANK_TOTAL);
    setTotals({
      done: p.done,
      remain: p.remain,
      streakDays: p.streakDays,
      wrong: p.wrong,
      fav: p.fav,
      correct: p.correct,
    });
    fetch("/api/stats/week")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { week?: number } | null) => {
        if (data && typeof data.week === "number") setWeek(data.week);
      })
      .catch(() => {
        /* offline: the local counters above still hold */
      });
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("shuatiya:progress", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("shuatiya:progress", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const pct = BANK_TOTAL > 0 ? Math.round((totals.done / BANK_TOTAL) * 100) : 0;

  return (
    <aside className="status-strip" aria-label={t.progressTitle}>
      <h2 className="strip-title">{t.progressTitle}</h2>
      <div
        className="meter"
        role="img"
        aria-label={formatMessage(t.progressMeterLabel, { pct, done: totals.done, total: BANK_TOTAL })}
      >
        <div className="meter-fill" style={{ width: pct + "%" }} />
      </div>
      <p className="meter-line">
        <span className="meter-count">{totals.done} / {BANK_TOTAL}</span>
        <span className="meter-pct">{pct}%</span>
      </p>
      <dl className="stat-row">
        <div className="stat">
          <dt className="stat-label">{t.progressDone}</dt>
          <dd className="stat-num">{totals.done}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">{t.progressRemain}</dt>
          <dd className="stat-num">{totals.remain}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">{t.progressStreak}</dt>
          <dd className="stat-num">
            {totals.streakDays}
            <span className="stat-sub">{t.progressStreakUnit}</span>
          </dd>
        </div>
        <div className="stat">
          <dt className="stat-label">{t.progressWrong}</dt>
          <dd className="stat-num">{totals.wrong}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">{t.progressFav}</dt>
          <dd className="stat-num">{totals.fav}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">{t.progressCorrect}</dt>
          <dd className="stat-num">{totals.correct}</dd>
        </div>
      </dl>
      {week !== null && week > 0 ? (
        <p className="strip-week">
          <span className="week-count">{formatMessage(t.weekCount, { n: week })}</span>
          <span className="week-note">{t.weekNote}</span>
        </p>
      ) : null}
      <p className="strip-note">{t.progressLocalNote}</p>
    </aside>
  );
}
