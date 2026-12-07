// 冲刺计划（会员权益）：访客填入面试日期，计划把剩余题量按日倒排到面试前一天。
// 纯函数，工具渲染的每一天都来自这里——没有第二份倒排逻辑。

export type SprintDay = {
  date: string; // YYYY-MM-DD
  label: string; // 第 1 天 …
  quota: number; // 这一天要完成的题量
  questionsLeftAfter: number;
};

export type SprintPlan = {
  interviewDate: string;
  daysLeft: number;
  remaining: number;
  perDay: number;
  schedule: SprintDay[];
  feasible: boolean;
  note: string;
};

export function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysBetween(fromKey: string, toKey: string): number {
  const from = Date.parse(`${fromKey}T00:00:00`);
  const to = Date.parse(`${toKey}T00:00:00`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return NaN;
  return Math.round((to - from) / 86_400_000);
}

/** 按日倒排剩余题量：从今天起到面试日前一天，每天 quota 题，总量恰好覆盖 remaining。 */
export function buildSprintPlan(interviewDate: string, remaining: number, today = new Date()): SprintPlan {
  const todayKey = localDayKey(today);
  const days = daysBetween(todayKey, interviewDate);

  if (!Number.isFinite(days) || days < 0) {
    return {
      interviewDate,
      daysLeft: 0,
      remaining,
      perDay: 0,
      schedule: [],
      feasible: false,
      note: "面试日期在今天之前：换一个日期，计划会重新倒排。",
    };
  }

  if (days === 0) {
    return {
      interviewDate,
      daysLeft: 0,
      remaining,
      perDay: remaining,
      schedule: [],
      feasible: remaining > 0,
      note:
        remaining > 0
          ? `就是今天：把剩余的 ${remaining} 道题一次刷完。`
          : "题库已经刷完，冲刺计划没有要排的题。",
    };
  }

  if (remaining <= 0) {
    return {
      interviewDate,
      daysLeft: days,
      remaining: 0,
      perDay: 0,
      schedule: [],
      feasible: true,
      note: `离面试还有 ${days} 天，题库已经刷完：错题复刷保持手感即可。`,
    };
  }

  const perDay = Math.ceil(remaining / days);
  const schedule: SprintDay[] = [];
  let left = remaining;
  for (let i = 0; i < days; i += 1) {
    const dayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const quota = Math.min(perDay, left);
    left -= quota;
    schedule.push({
      date: localDayKey(dayDate),
      label: `第 ${i + 1} 天`,
      quota,
      questionsLeftAfter: Math.max(0, left),
    });
    if (left <= 0) break;
  }

  return {
    interviewDate,
    daysLeft: days,
    remaining,
    perDay,
    schedule,
    feasible: true,
    note: `离面试还有 ${days} 天：每天 ${perDay} 题，面试前把 ${remaining} 道题刷完。`,
  };
}
