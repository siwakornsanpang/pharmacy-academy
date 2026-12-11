"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import type { Course } from "@/lib/mock/types";
import { Badge, s } from "./ui";
import { useStore } from "@/lib/store";
import { isSequential } from "@/lib/rules";
import { PROGRESS_STATUS, learnerProgress, type CellState } from "@/lib/progress";
import { toast } from "@/lib/alert";

const A = "/backoffice/module/academy";

function Cell({ c }: { c: CellState }) {
  if (c.kind === "done") return <span style={{ color: "#2f7d5b", fontWeight: 600 }}>✓</span>;
  if (c.kind === "partial") return <span style={{ color: "#a16207", fontSize: "0.8rem" }}>{c.percent}%</span>;
  if (c.kind === "locked") return <span style={{ color: "#c9c4a8" }}>🔒</span>;
  return <span style={{ color: "#c9c4a8" }}>—</span>;
}

/** แท็บ "ความคืบหน้า" — ตารางผู้เรียน × บทเรียน ดูว่าใครติดอยู่ตรงไหน */
export function ProgressPanel({ course }: { course: Course }) {
  const [enrollments] = useStore("enrollments");
  const [pharmacists] = useStore("pharmacists");
  const [lessonProgress] = useStore("lessonProgress");
  const [examAttempts] = useStore("examAttempts");
  const real = { lessons: lessonProgress, exams: examAttempts };
  const [filter, setFilter] = useState<"" | keyof typeof PROGRESS_STATUS>("");
  const [q, setQ] = useState("");
  const seq = isSequential(course);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return enrollments
      .filter((e) => e.kind === "course" && e.refId === course.id && !e.revokedAt)
      .map((e) => ({ e, p: pharmacists.find((x) => x.id === e.pharmacistId), pr: learnerProgress(course, e, seq, real) }))
      .filter((r) => (!filter || r.pr.status === filter) && (!t || r.p?.name.toLowerCase().includes(t) || r.p?.license.toLowerCase().includes(t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrollments, pharmacists, course, seq, filter, q, lessonProgress, examAttempts]);

  const all = enrollments.filter((e) => e.kind === "course" && e.refId === course.id && !e.revokedAt).map((e) => learnerProgress(course, e, seq, real));
  const count = (k: keyof typeof PROGRESS_STATUS) => all.filter((p) => p.status === k).length;

  return (
    <>
      <div className={s.row} style={{ marginBottom: "0.8rem" }}>
        {(Object.keys(PROGRESS_STATUS) as (keyof typeof PROGRESS_STATUS)[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`${s.badge} ${filter === k ? s.brand : s.mutedBadge}`}
            style={{ border: filter === k ? "1px solid #737300" : "1px solid transparent", cursor: "pointer", padding: "0.3rem 0.75rem" }}
            onClick={() => setFilter(filter === k ? "" : k)}
          >
            {PROGRESS_STATUS[k].label} {count(k)}
          </button>
        ))}
      </div>
      <div className={s.toolbar}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อหรือเลข ภ." />
        <button className={s.ghost} type="button" onClick={() => toast(`ส่งออก Excel ${rows.length} แถว (mockup)`, "info")}>
          <Download size={16} /> ส่งออก Excel
        </button>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th style={{ position: "sticky", left: 0, background: "#f7f4ea", zIndex: 1 }}>ผู้เรียน</th>
              {course.lessons.map((l, i) => (
                <th key={l.id} className={s.center} title={l.title}>บท {i + 1}</th>
              ))}
              {course.exam && <th className={s.center}>ข้อสอบ</th>}
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={course.lessons.length + 3} className={s.empty}>ไม่มีผู้เรียนตามเงื่อนไข</td></tr>}
            {rows.map(({ e, p, pr }) => (
              <tr key={e.id}>
                <td style={{ position: "sticky", left: 0, background: "white", minWidth: 190 }}>
                  <Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link>
                  <div className={`${s.tiny} ${s.mono}`}>{p?.license}</div>
                </td>
                {pr.lessons.map((c, i) => <td key={i} className={s.center}><Cell c={c} /></td>)}
                {course.exam && (
                  <td className={s.center} style={{ whiteSpace: "nowrap" }}>
                    {pr.exam.kind === "passed" && <span style={{ color: "#2f7d5b" }}>✓ {pr.exam.score}/{pr.exam.max}</span>}
                    {pr.exam.kind === "failed" && <span style={{ color: "#b91c1c" }}>✗ {pr.exam.score}/{pr.exam.max} <span className={s.tiny}>({pr.exam.attempts} ครั้ง)</span></span>}
                    {pr.exam.kind === "todo" && <span style={{ color: "#c9c4a8" }}>{seq ? "🔒" : "—"}</span>}
                  </td>
                )}
                <td><Badge tone={PROGRESS_STATUS[pr.status].tone}>{PROGRESS_STATUS[pr.status].label}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.tiny}>
        ✓ จบแล้ว · ตัวเลข % = ดูวิดีโอไปแล้ว · 🔒 ยังไม่เปิด (เรียนตามลำดับ) · — ยังไม่เริ่ม · ชี้ที่หัวคอลัมน์เพื่อดูชื่อบท
      </p>
    </>
  );
}
