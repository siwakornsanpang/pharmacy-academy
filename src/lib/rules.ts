import type { Article, Course, CpeSettings, CreditRecord, Pharmacist, Video } from "./mock/types";

export interface ReadinessCheck {
  label: string;
  ok: boolean;
}

/**
 * เงื่อนไขก่อนเผยแพร่คอร์ส
 * - มีบทเรียนอย่างน้อย 1 บท
 * - ทุกบทเลือกวิดีโอที่พร้อมใช้งานแล้ว
 * - คอร์ส CPE ต้องมีแบบทดสอบท้ายคอร์สอย่างน้อย 1 ข้อ (ต้องสอบผ่านจึงได้หน่วยกิต)
 * - คอร์ส CPE ต้องมี Conference Code และจำนวนหน่วยกิต > 0 (ใช้ส่งรายงานศูนย์การศึกษาต่อเนื่อง)
 */
export function coursePublishChecks(c: Course, videos: Video[], cpe?: CpeSettings): ReadinessCheck[] {
  const ready = (id: string | null) => videos.some((v) => v.id === id && v.status === "READY");
  const checks: ReadinessCheck[] = [
    { label: "มีบทเรียนอย่างน้อย 1 บท", ok: c.lessons.length > 0 },
    {
      label: "ทุกบทเรียนเลือกวิดีโอที่พร้อมใช้งานแล้ว",
      ok: c.lessons.length > 0 && c.lessons.every((l) => ready(l.videoId)),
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

function cpeItemChecks(item: { credits: number; conferenceCode: string }, cpe?: CpeSettings): ReadinessCheck[] {
  const checks: ReadinessCheck[] = [{ label: "ระบุจำนวนหน่วยกิต CPE มากกว่า 0", ok: item.credits > 0 }];
  if (cpe?.requireConferenceCode ?? true) {
    checks.push({ label: "ระบุ Conference Code", ok: item.conferenceCode.trim().length > 0 });
  }
  return checks;
}

// ---------------------------------------------------------------
// รอบสะสมหน่วยกิตของเภสัชกร
// ---------------------------------------------------------------
export type CycleStatus = "done" | "on_track" | "at_risk";

export interface CpeCycle {
  start: Date;
  end: Date;
  earned: number;
  target: number;
  remaining: number;
  percent: number;
  monthsLeft: number;
  status: CycleStatus;
}

export function cpeCycle(p: Pharmacist, records: CreditRecord[], cpe: CpeSettings, now = new Date()): CpeCycle {
  const start = new Date(p.cpeCycleStart);
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + cpe.cycleYears);
  const earned = records
    .filter((r) => r.pharmacistId === p.id && r.type === "CPE" && new Date(r.earnedAt) >= start && new Date(r.earnedAt) < end)
    .reduce((n, r) => n + r.credits, 0);
  const monthsLeft = Math.max(0, Math.round((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.4)));
  const remaining = Math.max(0, cpe.targetCredits - earned);
  const status: CycleStatus = remaining === 0 ? "done" : monthsLeft <= cpe.warnMonthsBeforeEnd ? "at_risk" : "on_track";
  return { start, end, earned, target: cpe.targetCredits, remaining, percent: Math.min(100, (earned / cpe.targetCredits) * 100), monthsLeft, status };
}

export const CYCLE_STATUS = {
  done: { label: "ครบเกณฑ์แล้ว", tone: "success" as const },
  on_track: { label: "อยู่ระหว่างสะสม", tone: "info" as const },
  at_risk: { label: "ใกล้หมดรอบ ยังไม่ครบ", tone: "danger" as const },
};

/** รายงานหน่วยกิตที่ยังไม่ส่ง และเกินกำหนด */
export function reportOverdueDays(r: CreditRecord, cpe: CpeSettings, now = new Date()): number {
  if (r.reportStatus !== "pending") return 0;
  const days = Math.floor((now.getTime() - new Date(r.earnedAt).getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, days - cpe.reportWithinDays);
}
