"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import type { Course, Question, QuizSettings } from "@/lib/mock/types";
import { Field, Modal, s } from "./ui";
import { useStore, newId } from "@/lib/store";
import { toDateInput } from "@/lib/format";
import { toast } from "@/lib/alert";

const A = "/backoffice/module/academy";

function cloneQuestions(qs: Question[]): Question[] {
  return qs.map((q) => {
    const id = newId("q");
    return { ...q, id, options: q.options.map((o, i) => ({ ...o, id: `${id}-o${i}` })) };
  });
}
function cloneQuiz(q: QuizSettings | null): QuizSettings | null {
  return q ? { ...q, questions: cloneQuestions(q.questions) } : null;
}

/** ตัดคำว่า "รุ่นที่ N" ออกจากชื่อ แล้วต่อด้วยรุ่นใหม่ */
function titleForBatch(title: string, batch: number) {
  const base = title.replace(/\s*\(?รุ่นที่\s*\d+\)?\s*$/u, "").trim();
  return `${base} รุ่นที่ ${batch}`;
}

/**
 * เปิดรุ่นใหม่ = คัดลอกคอร์สเดิม (บทเรียน วิดีโอ คำถาม ข้อสอบ ราคา) เป็นคอร์สใหม่สถานะฉบับร่าง
 * ไม่คัดลอก: ผู้เรียน คำสั่งซื้อ ใบรับรอง สถิติ
 */
export function NewBatchModal({ course, onClose }: { course: Course; onClose: () => void }) {
  const router = useRouter();
  const [courses, setCourses] = useStore("courses");
  const seriesId = course.seriesId ?? course.id;
  const siblings = courses.filter((c) => (c.seriesId ?? c.id) === seriesId);
  const nextBatch = Math.max(...siblings.map((c) => c.batch ?? 1)) + 1;

  const [batch, setBatch] = useState(nextBatch);
  const [title, setTitle] = useState(titleForBatch(course.title, nextBatch));
  const [enrollDeadline, setEnrollDeadline] = useState("");
  const [endAt, setEndAt] = useState("");
  const [copyExam, setCopyExam] = useState(true);
  const [copyCodes, setCopyCodes] = useState(false);

  const create = () => {
    if (!title.trim()) return toast("กรุณากรอกชื่อคอร์ส", "warning");
    const now = new Date().toISOString();
    const copy: Course = {
      ...course,
      id: newId("course"),
      title: title.trim(),
      seriesId,
      batch,
      status: "draft",
      enrollments: 0,
      completions: 0,
      rating: 0,
      revenue: 0,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
      enrollDeadline: enrollDeadline ? new Date(enrollDeadline).toISOString() : null,
      endAt: endAt ? new Date(endAt).toISOString() : null,
      activityCodes: copyCodes ? course.activityCodes.map((c) => ({ ...c })) : [],
      exam: copyExam ? cloneQuiz(course.exam) : null,
      lessons: course.lessons.map((l) => ({
        ...l,
        id: newId("lesson"),
        documents: l.documents.map((d) => ({ ...d, id: newId("doc") })),
        videoQuestions: cloneQuestions(l.videoQuestions),
        quiz: cloneQuiz(l.quiz),
      })),
    };
    setCourses((list) => [copy, ...list.map((c) => (c.id === course.id && !c.seriesId ? { ...c, seriesId, batch: c.batch ?? 1 } : c))]);
    toast(`สร้างรุ่นที่ ${batch} แล้ว (ฉบับร่าง)`);
    router.push(`${A}/courses/${copy.id}`);
  };

  return (
    <Modal
      title="เปิดรุ่นใหม่ (คัดลอกคอร์สนี้)"
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={create}><Copy size={16} /> สร้างรุ่นที่ {batch}</button>
        </>
      }
    >
      <div className={s.stack}>
        <div className={s.grid2}>
          <Field label="รุ่นที่">
            <input type="number" min={1} value={batch} onChange={(e) => { const b = Number(e.target.value); setBatch(b); setTitle(titleForBatch(course.title, b)); }} />
          </Field>
          <div />
        </div>
        <Field label="ชื่อคอร์สรุ่นใหม่"><input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <div className={s.grid2}>
          <Field label="วันปิดรับสมัคร" hint={`(รุ่นเดิม ${toDateInput(course.enrollDeadline) || "—"})`}>
            <input type="date" value={enrollDeadline} onChange={(e) => setEnrollDeadline(e.target.value)} />
          </Field>
          <Field label="วันสิ้นสุดคอร์ส" hint={`(รุ่นเดิม ${toDateInput(course.endAt) || "—"})`}>
            <input type="date" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
          </Field>
        </div>
        <div className={s.notice}>
          <b>คัดลอกให้:</b> ข้อมูลคอร์ส ราคา หน่วยกิต บทเรียน {course.lessons.length} บท (วิดีโอ บทความ คำถามระหว่างดู คำถามท้ายบท เอกสาร) และการตั้งค่าเรียนตามลำดับ
          <br />
          <b>ไม่คัดลอก:</b> ผู้เรียน คำสั่งซื้อ ใบรับรอง และสถิติ — รุ่นใหม่เริ่มเป็นฉบับร่าง
        </div>
        <label className={s.check}><input type="checkbox" checked={copyExam} onChange={(e) => setCopyExam(e.target.checked)} /> คัดลอกแบบทดสอบท้ายคอร์ส ({course.exam?.questions.length ?? 0} ข้อ)</label>
        {course.creditType === "CPE" && (
          <label className={s.check}>
            <input type="checkbox" checked={copyCodes} onChange={(e) => setCopyCodes(e.target.checked)} /> คัดลอกรหัสกิจกรรม CPE เดิม <span className={s.tiny}>(ปกติรุ่นใหม่ต้องขอรหัสใหม่)</span>
          </label>
        )}
      </div>
    </Modal>
  );
}
