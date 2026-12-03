import type { Course, Video } from "./mock/types";

export interface ReadinessCheck {
  label: string;
  ok: boolean;
}

/**
 * เงื่อนไขก่อนเผยแพร่คอร์ส
 * - มีบทเรียนอย่างน้อย 1 บท
 * - ทุกบทเลือกวิดีโอที่พร้อมใช้งานแล้ว
 * - คอร์สที่ให้ CPE ต้องมีแบบทดสอบท้ายคอร์สอย่างน้อย 1 ข้อ (เพราะต้องสอบผ่านจึงได้หน่วยกิต)
 */
export function coursePublishChecks(c: Course, videos: Video[]): ReadinessCheck[] {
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
  }
  return checks;
}

export function coursePublishBlockers(c: Course, videos: Video[]): string[] {
  return coursePublishChecks(c, videos)
    .filter((x) => !x.ok)
    .map((x) => x.label);
}
