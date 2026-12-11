// 会员导出（PDF / Excel）：把进度与错题清单生成文件，全部在访客设备上完成。
// 权益按后端契约经 /api/auth/me 的 entitlements 校验：只有会员
// （entitlements.export_per_month = 20）能看到并使用这两个导出按钮；
// 匿名访客看到的是如实的会员说明，不会拿到文件。
// 「每月 20 次」的已用次数由设备上的当月计数器记录（会员云同步开通后由
// 服务端接管计数），到达 20 次后按钮停用并如实提示。
//
// pdf-lib / xlsx / 字体都按需动态加载，只在实际导出时进入浏览器。

import { track } from "../track";
import { bank, DOMAIN_LABELS, loadRecord, progressTotals, type PracticeQuestion } from "./engine";

export type WrongBookRow = {
  domain: string;
  question: string;
  yourAnswer: string;
  correctAnswer: string;
  why: string;
};

export type MemberEntitlements = {
  tier: string;
  export_per_month: number;
  sprint_plan: boolean;
  synced_devices: number;
};

/** 会话与权益：匿名返回 null；会员返回档位与每月导出次数等权益。 */
export async function fetchMemberEntitlements(): Promise<MemberEntitlements | null> {
  try {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return null;
    const data = (await res.json()) as {
      user?: null | {
        tier?: string;
        entitlements?: { export_per_month?: number; sprint_plan?: boolean; synced_devices?: number };
      };
    };
    if (!data.user) return null;
    const ent = data.user.entitlements ?? {};
    return {
      tier: data.user.tier ?? "free",
      export_per_month: Number(ent.export_per_month ?? 0),
      sprint_plan: Boolean(ent.sprint_plan),
      synced_devices: Number(ent.synced_devices ?? 0),
    };
  } catch {
    return null;
  }
}

// 设备上的当月导出计数（每月 20 次）。月份用本地日历月，跨月自动归零。
const EXPORT_QUOTA_KEY = "shuatiya.memberExport";

function monthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function memberExportUsedThisMonth(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(EXPORT_QUOTA_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { month?: string; used?: number };
    if (parsed.month !== monthKey()) return 0;
    return Math.max(0, Number(parsed.used ?? 0));
  } catch {
    return 0;
  }
}

export function countMemberExport(): void {
  if (typeof window === "undefined") return;
  try {
    const used = memberExportUsedThisMonth() + 1;
    window.localStorage.setItem(EXPORT_QUOTA_KEY, JSON.stringify({ month: monthKey(), used }));
  } catch {
    /* storage blocked: the file was still generated */
  }
}

// first_paid_use（漏斗契约：付费用户首次使用任一付费功能，只计一次）的去重：
// 设备上的 localStorage 标记跨会话去重，模块级标记兜底同一页面会话内的重复
// 调用；存储被拦时宁可上报（可能重复）也绝不漏报。后端 /api/pay/webhook 已按
// transaction 幂等记录 purchase；这里的标记只负责客户端这一步不重复上报。
const FIRST_PAID_USE_KEY = "shuatiya.firstPaidUse";

let firstPaidUseSent = false;

/** 付费用户首次使用付费功能时上报 first_paid_use(offer_id, plan_id)；同一设备只上报一次。 */
export function trackFirstPaidUse(planId: string, offerId = "vip"): void {
  if (typeof window === "undefined" || firstPaidUseSent) return;
  firstPaidUseSent = true;
  let first = false;
  try {
    first = !window.localStorage.getItem(FIRST_PAID_USE_KEY);
    if (first) window.localStorage.setItem(FIRST_PAID_USE_KEY, "1");
  } catch {
    first = true; // storage blocked: report rather than lose the step forever
  }
  if (!first) return;
  track("first_paid_use", { offer_id: offerId, plan_id: planId });
}

export function progressSummaryRows(): { label: string; value: string }[] {
  const record = loadRecord();
  const totals = progressTotals(record);
  return [
    { label: "已完成题数", value: `${totals.done} / ${totals.total}` },
    { label: "答对题数", value: String(totals.correct) },
    { label: "错题本", value: String(totals.wrong) },
    { label: "收藏", value: String(totals.fav) },
    { label: "连续打卡", value: `${totals.streakDays} 天` },
  ];
}

export function wrongBookRows(): WrongBookRow[] {
  const record = loadRecord();
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  return record.wrong
    .map((id) => byId.get(id))
    .filter((q): q is PracticeQuestion => Boolean(q))
    .map((q) => {
      const answer = record.answered[q.id];
      const yourAnswer = answer
        ? answer.picked.map((i) => q.options[i]?.key ?? "?").join("、")
        : "—";
      return {
        domain: DOMAIN_LABELS[q.domain] ?? q.domain,
        question: q.stemZh,
        yourAnswer,
        correctAnswer: q.answerKeys.join("、"),
        why: q.explanationZh,
      };
    });
}

function timestampLabel(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function downloadBlob(data: ArrayBuffer, mime: string, filename: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

type PdfFont = { widthOfTextAtSize(text: string, size: number): number };

/** CJK 可以在任意字符处换行；拉丁词按整词尽量不拆。 */
function wrapText(text: string, font: PdfFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = "";
  let currentIsLatin = false;
  for (const ch of text) {
    const isLatin = /[A-Za-z0-9]/.test(ch);
    const next = current + ch;
    if (font.widthOfTextAtSize(next, size) > maxWidth && current.length > 0) {
      if (currentIsLatin && isLatin && current.includes(" ")) {
        const cut = current.lastIndexOf(" ");
        lines.push(current.slice(0, cut));
        current = current.slice(cut + 1) + ch;
      } else {
        lines.push(current);
        current = ch;
      }
    } else {
      current = next;
    }
    currentIsLatin = isLatin;
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

export type ExportResult = { ok: true; filename: string } | { ok: false; message: string };

/** 会员：进度与错题清单 → PDF（内嵌 Noto Sans SC 子集字体，文件在设备上生成）。 */
export async function exportProgressPdf(): Promise<ExportResult> {
  try {
    const summary = progressSummaryRows();
    const rows = wrongBookRows();
    const [{ PDFDocument, rgb }, fontkitModule] = await Promise.all([
      import("pdf-lib"),
      import("@pdf-lib/fontkit"),
    ]);
    const fontkit = (fontkitModule as { default?: unknown }).default ?? fontkitModule;
    const fontRes = await fetch("/fonts/notosanssc-subset.otf");
    if (!fontRes.ok) return { ok: false, message: "字体资源没有加载成功，请稍后再试。" };
    const fontBytes = await fontRes.arrayBuffer();

    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit as Parameters<typeof pdf.registerFontkit>[0]);
    const font = await pdf.embedFont(fontBytes, { subset: false });

    const pageW = 595.28;
    const pageH = 841.89;
    const margin = 56;
    const contentW = pageW - margin * 2;
    const ink = rgb(0.06, 0.09, 0.13);
    const dim = rgb(0.4, 0.45, 0.52);

    let page = pdf.addPage([pageW, pageH]);
    let y = pageH - margin;

    const drawLine = (text: string, size: number, color = ink, gap = 6) => {
      for (const line of wrapText(text, font, size, contentW)) {
        if (y - size < margin) {
          page = pdf.addPage([pageW, pageH]);
          y = pageH - margin;
        }
        page.drawText(line, { x: margin, y: y - size, size, font, color });
        y -= size + gap;
      }
    };

    drawLine("刷题呀 · 学习进度与错题清单", 20, ink, 4);
    drawLine(`生成时间：${new Date().toLocaleString("zh-CN")} · AWS Solutions Architect Associate 题库`, 10, dim, 14);

    drawLine("进度概览", 14, ink, 6);
    for (const row of summary) drawLine(`${row.label}：${row.value}`, 11, ink, 4);
    y -= 8;

    drawLine(`错题清单（${rows.length} 题）`, 14, ink, 6);
    if (rows.length === 0) {
      drawLine("错题本现在是空的：把做错的题再来一遍，清单会出现在这里。", 11, dim, 4);
    }
    rows.forEach((row, index) => {
      drawLine(`${index + 1}. ${row.domain}`, 12, ink, 3);
      drawLine(row.question, 11, ink, 3);
      drawLine(`你的答案：${row.yourAnswer} · 正确答案：${row.correctAnswer}`, 10, dim, 3);
      drawLine(`解析：${row.why}`, 10, dim, 10);
    });

    const bytes = await pdf.save();
    const filename = `刷题呀学习进度报告-${timestampLabel()}.pdf`;
    downloadBlob(bytes.buffer as ArrayBuffer, "application/pdf", filename);
    return { ok: true, filename };
  } catch {
    return { ok: false, message: "PDF 生成失败，请稍后再试。" };
  }
}

/** 会员：进度与错题清单 → Excel（.xlsx，两个工作表：进度概览、错题清单）。 */
export async function exportProgressXlsx(): Promise<ExportResult> {
  try {
    const XLSX = await import("xlsx");
    const lib = (XLSX as unknown as { default?: typeof XLSX }).default ?? XLSX;
    const summary = progressSummaryRows();
    const rows = wrongBookRows();

    const wb = lib.utils.book_new();
    const summarySheet = lib.utils.aoa_to_sheet([
      ["刷题呀 · 学习进度概览"],
      [`生成时间`, new Date().toLocaleString("zh-CN")],
      [],
      ["项目", "数值"],
      ...summary.map((row) => [row.label, row.value]),
    ]);
    lib.utils.book_append_sheet(wb, summarySheet, "进度概览");

    const wrongSheet = lib.utils.aoa_to_sheet([
      ["所属章节", "题干", "你的答案", "正确答案", "解析"],
      ...rows.map((row) => [row.domain, row.question, row.yourAnswer, row.correctAnswer, row.why]),
    ]);
    lib.utils.book_append_sheet(wb, wrongSheet, "错题清单");

    const bytes = lib.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    const filename = `刷题呀学习记录-${timestampLabel()}.xlsx`;
    downloadBlob(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename);
    return { ok: true, filename };
  } catch {
    return { ok: false, message: "Excel 生成失败，请稍后再试。" };
  }
}
