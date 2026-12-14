// The SAA practice tool's engine: types, the local record (localStorage),
// queue building, grading and the export payload. Pure functions plus the
// storage layer — no React, no site-config import, so the client tool and
// any measurement script can both use it. The bank itself is data:
// lib/practice/bank.json, the same file the Worker serves read-only.

import bankJson from "./bank.json";
import { localDateString } from "../track";

export type PracticeOption = { key: string; textZh: string; textEn: string };

export type PracticeQuestion = {
  id: string;
  domain: string; // d1 | d2 | d3 | d4
  type: "single" | "multiple";
  selectCount: number | null;
  difficulty: string; // 简单 | 中等 | 较难
  stemZh: string;
  stemEn: string;
  options: PracticeOption[];
  answerKeys: string[];
  explanationZh: string;
  explanationEn: string;
  docUrl: string;
  updatedAt: string;
};

export type PracticeDomain = { id: string; label: string; short: string; weight: number };

export type PracticeBank = {
  exam: string;
  examLabel: string;
  version: string;
  domains: PracticeDomain[];
  questions: PracticeQuestion[];
};

export const bank = bankJson as unknown as PracticeBank;

export const BANK_TOTAL = bank.questions.length;

export const DOMAIN_LABELS: Record<string, string> = Object.fromEntries(
  bank.domains.map((d) => [d.id, d.label]),
);

export function questionById(id: string): PracticeQuestion | undefined {
  return bank.questions.find((q) => q.id === id);
}

/** The SAA-C03 原题 the /practice/aws-saa worked example walks through, from
 * 选错 to 判错. The page reads it from the bank, never from a second copy. */
export const WORKED_EXAMPLE_ID = "saa-0209";

/** The option the worked example "picks": A (CloudFront) — the tempting but
 * wrong answer for a UDP workload that needs static inbound IPs. */
export const WORKED_EXAMPLE_PICKED: number[] = [0];

export function workedExampleQuestion(): PracticeQuestion | undefined {
  return questionById(WORKED_EXAMPLE_ID);
}

// ---------------------------------------------------------------------------
// The visitor's record: everything lives in this browser's localStorage.

export type AnswerRecord = { picked: number[]; correct: boolean; at: string };

export type PracticeRecord = {
  answered: Record<string, AnswerRecord>;
  wrong: string[]; // question ids currently in the 错题本
  fav: string[]; // bookmarked question ids
  streak: { last: string; count: number };
};

const STORAGE_KEY = "shuatiya.saa.v1";

const emptyRecord = (): PracticeRecord => ({
  answered: {},
  wrong: [],
  fav: [],
  streak: { last: "", count: 0 },
});

export function loadRecord(): PracticeRecord {
  if (typeof window === "undefined") return emptyRecord();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyRecord();
    const parsed = JSON.parse(raw) as Partial<PracticeRecord>;
    return {
      answered: parsed.answered && typeof parsed.answered === "object" ? parsed.answered : {},
      wrong: Array.isArray(parsed.wrong) ? parsed.wrong.filter((id) => typeof id === "string") : [],
      fav: Array.isArray(parsed.fav) ? parsed.fav.filter((id) => typeof id === "string") : [],
      streak:
        parsed.streak && typeof parsed.streak === "object"
          ? { last: String(parsed.streak.last ?? ""), count: Number(parsed.streak.count ?? 0) }
          : { last: "", count: 0 },
    };
  } catch {
    return emptyRecord();
  }
}

export function saveRecord(record: PracticeRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch { /* storage full or blocked: the session still works in memory */ }
}

/** One answer applied to the record: graded, stored, streak touched, and the
 * 错题本 updated (a wrong answer enters it; re-answer it correctly and it leaves). */
export function applyAnswer(
  record: PracticeRecord,
  question: PracticeQuestion,
  picked: number[],
): { record: PracticeRecord; correct: boolean } {
  const { correct } = grade(question, picked);
  const answered: Record<string, AnswerRecord> = {
    ...record.answered,
    [question.id]: { picked, correct, at: new Date().toISOString() },
  };
  let wrong = record.wrong;
  if (correct) {
    wrong = record.wrong.filter((id) => id !== question.id);
  } else if (!record.wrong.includes(question.id)) {
    wrong = [...record.wrong, question.id];
  }
  const streak = touchStreak(record.streak);
  return { record: { answered, wrong, fav: record.fav, streak }, correct };
}

function touchStreak(streak: PracticeRecord["streak"]): PracticeRecord["streak"] {
  const today = localDateString(new Date());
  if (streak.last === today) return streak;
  const yesterday = localDateString(new Date(Date.now() - 86_400_000));
  const count = streak.last === yesterday ? streak.count + 1 : 1;
  return { last: today, count: Math.max(count, 1) };
}

// ---------------------------------------------------------------------------
// One submission: the judgment, both explanation languages, and what the answer
// did to the record. The drill's 提交 and the page's worked example both go
// through here, so a visitor sees the same result card whether they answered
// the question themselves or read the worked example.

export type SubmitResult = {
  questionId: string;
  domain: string; // SAA-C03 的域：d1 | d2 | d3 | d4
  judgment: "correct" | "incorrect";
  correct: boolean;
  pickedKeys: string[]; // 选中的选项字母，按点选顺序
  answerKeys: string[]; // 正确选项字母
  correctIdx: number[];
  explanationZh: string; // 中文解析：正确项为何对、每个干扰项为何错
  explanationEn: string; // 同一份解析的英文原文
  wrongBookUpdated: boolean; // true = 这次作答把题目新收进了错题本
  streak: PracticeRecord["streak"]; // 连续打卡；本库只有 SAA-C03，所以这就是 SAA 的连续天数
  record: PracticeRecord;
};

/** 判一道题：返回对错与中英文解析；答错时题目进入错题本，并对 SAA 的连续打卡
 * 推进一天（同一本地日期内重复作答只算一天）。 */
export function submitAnswer(
  record: PracticeRecord,
  question: PracticeQuestion,
  picked: number[],
): SubmitResult {
  const alreadyInWrongBook = record.wrong.includes(question.id);
  const { record: next, correct } = applyAnswer(record, question, picked);
  const { correctIdx } = grade(question, picked);
  return {
    questionId: question.id,
    domain: question.domain,
    judgment: correct ? "correct" : "incorrect",
    correct,
    pickedKeys: picked.map((i) => question.options[i]?.key ?? "?"),
    answerKeys: [...question.answerKeys],
    correctIdx,
    explanationZh: question.explanationZh,
    explanationEn: question.explanationEn,
    wrongBookUpdated: !correct && !alreadyInWrongBook,
    streak: next.streak,
    record: next,
  };
}

/** submitAnswer + 落盘 + 通知进度胶囊：提交按钮调这一个。 */
export function submitAndSave(
  record: PracticeRecord,
  question: PracticeQuestion,
  picked: number[],
): SubmitResult {
  const result = submitAnswer(record, question, picked);
  saveRecord(result.record);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("shuatiya:progress"));
  }
  return result;
}

// ---------------------------------------------------------------------------
// Grading: the picked option indexes must match the answer keys exactly.

export function grade(question: PracticeQuestion, picked: number[]): { correct: boolean; correctIdx: number[] } {
  const correctIdx = question.answerKeys
    .map((key) => question.options.findIndex((o) => o.key === key))
    .filter((i) => i >= 0);
  const a = [...picked].sort();
  const b = [...correctIdx].sort();
  const correct = a.length === b.length && a.every((v, i) => v === b[i]);
  return { correct, correctIdx };
}

// ---------------------------------------------------------------------------
// Queues: the four 抽题 modes, returning question ids.

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type PracticeMode = "sequential" | "random" | "domain" | "wrong";

export function buildQueue(
  mode: PracticeMode,
  domain: string,
  record: PracticeRecord,
  questions: PracticeQuestion[] = bank.questions,
): string[] {
  // 章节范围 is a standing filter: it applies in every mode, so the visible
  // control always changes the queue (顺序刷题 in one 章节 = that 章节's
  // questions in order; 错题复刷 likewise).
  const pool = domain === "all" ? questions : questions.filter((q) => q.domain === domain);
  switch (mode) {
    case "random":
    case "domain":
      return shuffled(pool.map((q) => q.id));
    case "wrong":
      return pool.filter((q) => record.wrong.includes(q.id)).map((q) => q.id);
    case "sequential":
    default:
      return [...pool].sort((a, b) => a.id.localeCompare(b.id)).map((q) => q.id);
  }
}

// ---------------------------------------------------------------------------
// Totals for the progress capsule.

export type ProgressTotals = {
  done: number;
  correct: number;
  wrong: number;
  fav: number;
  streakDays: number;
  remain: number;
  total: number;
};

export function progressTotals(record: PracticeRecord, total: number = BANK_TOTAL): ProgressTotals {
  const answered = Object.values(record.answered);
  return {
    done: answered.length,
    correct: answered.filter((a) => a.correct).length,
    wrong: record.wrong.length,
    fav: record.fav.length,
    streakDays: record.streak.count,
    remain: Math.max(0, total - answered.length),
    total,
  };
}

// ---------------------------------------------------------------------------
// The export: a JSON document a visitor can keep or hand to another device.

export function exportPayload(record: PracticeRecord): string {
  const totals = progressTotals(record);
  return JSON.stringify(
    {
      app: "刷题呀",
      exam: bank.examLabel,
      bankVersion: bank.version,
      exportedAt: new Date().toISOString(),
      totals: {
        answered: totals.done,
        correct: totals.correct,
        wrongBook: totals.wrong,
        bookmarks: totals.fav,
        streakDays: totals.streakDays,
        bankTotal: totals.total,
      },
      answered: record.answered,
      wrongBook: record.wrong,
      bookmarks: record.fav,
      streak: record.streak,
    },
    null,
    2,
  );
}

/** Trigger the browser download of the study record (导出学习记录.json). */
export function downloadRecords(record: PracticeRecord): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([exportPayload(record)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "导出学习记录.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4_000);
}
