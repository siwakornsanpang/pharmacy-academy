import type { ActivityCode, Article, Course, CpeSettings, CreditRecord, Pharmacist, Video } from "./mock/types";

export interface ReadinessCheck {
  label: string;
  ok: boolean;
}

/**
 * เงื่อนไขก่อนเผยแพร่คอร์ส
 * - มีบทเรียนอย่างน้อย 1 บท
 * - ทุกบทเลือกวิดีโอที่พร้อมใช้งานแล้ว
 * - คอร์ส CPE ต้องมีแบบทดสอบท้ายคอร์สอย่างน้อย 1 ข้อ (ต้องสอบผ่านจึงได้หน่วยกิต)
 * - คอร์ส CPE ต้องมีรหัสกิจกรรมของปีปัจจุบัน และจำนวนหน่วยกิต > 0 (ใช้ส่งรายงาน ศศภ.)
 */
export function coursePublishChecks(c: Course, videos: Video[], cpe?: CpeSettings): ReadinessCheck[] {
  const ready = (id: string | null) => videos.some((v) => v.id === id && v.status === "READY");
  const checks: ReadinessCheck[] = [
    { label: "มีบทเรียนอย่างน้อย 1 บท", ok: c.lessons.length > 0 },
    {
      label: "ทุกบทเรียนมีเนื้อหาพร้อม (วิดีโอพร้อมใช้งาน / บทความมีเนื้อหา / ลิงก์มี URL)",
      ok:
        c.lessons.length > 0 &&
        c.lessons.every((l) =>
          l.type === "article" ? (l.articleId ? true : lessonHasContent(l.content)) : l.type === "link" ? Boolean(l.url?.trim()) : ready(l.videoId),
        ),
    },
  ];
  if (c.creditType === "CPE") {
    checks.push({ label: "คอร์ส CPE มีแบบทดสอบท้ายคอร์สอย่างน้อย 1 ข้อ", ok: (c.exam?.questions.length ?? 0) > 0 });
    checks.push(...cpeItemChecks(c, cpe));
  }
  return checks;
}

export function coursePublishBlockers(c: Course, videos: Video[], cpe?: CpeSettings): string[] {
  return coursePublishChecks(c, videos, cpe)
    .filter((x) => !x.ok)
    .map((x) => x.label);
}

/** เงื่อนไขก่อนเผยแพร่บทความ */
export function articlePublishBlockers(a: Article, cpe?: CpeSettings): string[] {
  const checks: ReadinessCheck[] = [];
  if (a.creditType === "CPE") {
    checks.push({ label: "บทความ CPE มีแบบทดสอบอย่างน้อย 1 ข้อ", ok: (a.test?.questions.length ?? 0) > 0 });
    checks.push(...cpeItemChecks(a, cpe));
  }
  return checks.filter((x) => !x.ok).map((x) => x.label);
}

function cpeItemChecks(item: { credits: number; activityCodes: ActivityCode[] }, cpe?: CpeSettings, now = new Date()): ReadinessCheck[] {
  const checks: ReadinessCheck[] = [{ label: "ระบุจำนวนหน่วยกิต CPE มากกว่า 0", ok: item.credits > 0 }];
  if (cpe?.requireActivityCode ?? true) {
    const y = now.getFullYear();
    checks.push({ label: `มีรหัสกิจกรรม (Conference Code) ของปี ${y + 543}`, ok: item.activityCodes.some((c) => c.year === y && c.code.trim()) });
  }
  return checks;
}

/** เตือนล่วงหน้า (ไม่บล็อก): ใกล้สิ้นปีแต่ยังไม่มีรหัสกิจกรรมของปีหน้า */
export function nextYearCodeMissing(item: { creditType: string; status: string; activityCodes: ActivityCode[] }, now = new Date()): number | null {
  if (item.creditType !== "CPE" || item.status !== "published") return null;
  if (now.getMonth() < 9) return null; // เตือนตั้งแต่ ต.ค.
  const next = now.getFullYear() + 1;
  return item.activityCodes.some((c) => c.year === next && c.code.trim()) ? null : next;
}

export const thaiYear = (y: number) => y + 543;

// ---------------------------------------------------------------
// รอบสะสมหน่วยกิต — รอบเดียวกันทั้งประเทศ (เช่น 2558–2562, 2563–2567, 2568–2572)
// เกณฑ์: ≥ targetCredits ต่อรอบ และ ≥ minPerYear ทุกปี
// ---------------------------------------------------------------
export function currentCycle(cpe: CpeSettings, now = new Date()) {
  const y = now.getFullYear();
  const startYear = cpe.firstCycleStartYear + Math.floor((y - cpe.firstCycleStartYear) / cpe.cycleYears) * cpe.cycleYears;
  const endYear = startYear + cpe.cycleYears - 1;
  const end = new Date(endYear, 11, 31, 23, 59);
  const monthsLeft = Math.max(0, Math.round((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.4)));
  return { startYear, endYear, end, monthsLeft, label: `${thaiYear(startYear)}–${thaiYear(endYear)}` };
}

export type CycleStatus = "done" | "at_risk" | "year_short" | "on_track";

export interface YearCredit {
  year: number;
  earned: number;
  ok: boolean;
  current: boolean;
}

export interface CpeCycle {
  startYear: number;
  endYear: number;
  label: string;
  earned: number;
  target: number;
  remaining: number;
  percent: number;
  monthsLeft: number;
  years: YearCredit[];
  thisYear: YearCredit;
  shortYears: number[];
  status: CycleStatus;
}

export function cpeCycle(p: Pharmacist, records: CreditRecord[], cpe: CpeSettings, now = new Date()): CpeCycle {
  const cyc = currentCycle(cpe, now);
  const y = now.getFullYear();
  const mine = records.filter((r) => r.pharmacistId === p.id && r.type === "CPE");
  const years: YearCredit[] = [];
  for (let yr = cyc.startYear; yr <= Math.min(y, cyc.endYear); yr++) {
    const earned = mine.filter((r) => new Date(r.earnedAt).getFullYear() === yr).reduce((n, r) => n + r.credits, 0);
    years.push({ year: yr, earned, ok: earned >= cpe.minPerYear, current: yr === y });
  }
  const earned = years.reduce((n, x) => n + x.earned, 0);
  const remaining = Math.max(0, cpe.targetCredits - earned);
  const thisYear = years[years.length - 1];
  // ปีที่ผ่านไปแล้วแต่ไม่ถึงขั้นต่ำ + ปีปัจจุบันถ้าเหลือ ≤ 3 เดือนแล้วยังไม่ถึง
  const shortYears = years.filter((x) => !x.ok && (!x.current || now.getMonth() >= 9)).map((x) => x.year);
  const status: CycleStatus =
    remaining === 0 && shortYears.length === 0
      ? "done"
      : remaining > 0 && cyc.monthsLeft <= cpe.warnMonthsBeforeEnd
        ? "at_risk"
        : shortYears.length > 0
          ? "year_short"
          : "on_track";
  return {
    startYear: cyc.startYear,
    endYear: cyc.endYear,
    label: cyc.label,
    earned,
    target: cpe.targetCredits,
    remaining,
    percent: Math.min(100, (earned / cpe.targetCredits) * 100),
    monthsLeft: cyc.monthsLeft,
    years,
    thisYear,
    shortYears,
    status,
  };
}

export const CYCLE_STATUS = {
  done: { label: "ครบเกณฑ์แล้ว", tone: "success" as const },
  at_risk: { label: "ใกล้หมดรอบ ยังไม่ครบ", tone: "danger" as const },
  year_short: { label: "ไม่ถึงขั้นต่ำรายปี", tone: "warning" as const },
  on_track: { label: "อยู่ระหว่างสะสม", tone: "info" as const },
};

/** รายงานหน่วยกิตที่ยังไม่ส่ง และเกินกำหนด */
export function reportOverdueDays(r: CreditRecord, cpe: CpeSettings, now = new Date()): number {
  if (r.reportStatus !== "pending") return 0;
  const days = Math.floor((now.getTime() - new Date(r.earnedAt).getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, days - cpe.reportWithinDays);
}

/** บทความมีเนื้อหาจริง (ไม่ใช่แค่ข้อความตั้งต้นหรือแท็กว่าง) */
export function lessonHasContent(html?: string) {
  const text = (html ?? "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  return text.length > 0;
}

// ---------------------------------------------------------------
// กติกาวิดีโอ / เรียนตามลำดับ — ค่าเริ่มต้นตามแบบที่ระบบเดิม (Moodle + Video Time) ใช้
// ---------------------------------------------------------------
export function videoRules(l: { minWatchPercent?: number; preventSkip?: boolean; resumePlayback?: boolean }) {
  return {
    minWatchPercent: l.minWatchPercent ?? 100,
    preventSkip: l.preventSkip ?? true,
    resumePlayback: l.resumePlayback ?? true,
  };
}

export const isSequential = (c: { sequential?: boolean }) => c.sequential ?? true;

export const LINK_KIND_LABEL = {
  zoom: "Zoom / คลาสสด",
  youtube: "YouTube / คลิปภายนอก",
  drive: "Google Drive / เอกสาร",
  form: "แบบฟอร์ม / แบบประเมิน",
  other: "เว็บไซต์อื่น",
} as const;

export function detectLinkKind(url: string): "zoom" | "youtube" | "drive" | "form" | "other" {
  const u = url.toLowerCase();
  if (u.includes("zoom.us") || u.includes("teams.microsoft") || u.includes("meet.google")) return "zoom";
  if (u.includes("youtube.com") || u.includes("youtu.be") || u.includes("vimeo.com")) return "youtube";
  if (u.includes("forms.gle") || u.includes("docs.google.com/forms")) return "form";
  if (u.includes("drive.google") || u.includes("docs.google")) return "drive";
  return "other";
}
