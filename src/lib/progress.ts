import type { Course, Enrollment } from "./mock/types";

/**
 * ความคืบหน้ารายบท (mockup) — ข้อมูลจำลองเก็บแค่ % รวมของผู้เรียน
 * จึงแปลง % รวม → สถานะแต่ละบท + ข้อสอบ แบบคงที่ (ระบบจริงจะเก็บรายบทจริง)
 */
export type CellState = { kind: "done" } | { kind: "partial"; percent: number } | { kind: "locked" } | { kind: "todo" };

export interface LearnerProgress {
  lessons: CellState[];
  exam: { kind: "passed" | "failed" | "todo" | "none"; score?: number; max?: number; attempts?: number };
  completed: boolean;
  status: "completed" | "stuck_exam" | "in_progress" | "not_started";
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function learnerProgress(c: Course, e: Enrollment, sequential: boolean): LearnerProgress {
  const n = c.lessons.length;
  const units = n + (c.exam ? 1 : 0);
  const max = c.exam?.questions.reduce((a, q) => a + q.score, 0) ?? 0;
  const pass = Math.ceil((max * (c.exam?.passPercent ?? 0)) / 100);
  const h = hash(e.id);

  if (e.completed) {
    return {
      lessons: c.lessons.map(() => ({ kind: "done" })),
      exam: c.exam ? { kind: "passed", score: Math.min(max, pass + (h % Math.max(1, max - pass + 1))), max, attempts: 1 + (h % 2) } : { kind: "none" },
      completed: true,
      status: "completed",
    };
  }
  const doneUnits = Math.min(n, Math.floor((e.progress / 100) * units));
  const lessons: CellState[] = c.lessons.map((_, i) => {
    if (i < doneUnits) return { kind: "done" };
    if (i === doneUnits) return e.progress > 0 ? { kind: "partial", percent: 20 + (h % 60) } : { kind: "todo" };
    return sequential ? { kind: "locked" } : { kind: "todo" };
  });
  const allLessonsDone = doneUnits >= n && n > 0;
  const exam: LearnerProgress["exam"] = !c.exam
    ? { kind: "none" }
    : allLessonsDone
      ? { kind: "failed", score: Math.max(0, pass - 1 - (h % 5)), max, attempts: 1 + (h % 3) }
      : { kind: "todo" };
  return {
    lessons,
    exam,
    completed: false,
    status: allLessonsDone ? "stuck_exam" : e.progress > 0 ? "in_progress" : "not_started",
  };
}

export const PROGRESS_STATUS = {
  completed: { label: "จบคอร์สแล้ว", tone: "success" as const },
  stuck_exam: { label: "ติดข้อสอบ", tone: "danger" as const },
  in_progress: { label: "กำลังเรียน", tone: "warning" as const },
  not_started: { label: "ยังไม่เริ่ม", tone: "muted" as const },
};
