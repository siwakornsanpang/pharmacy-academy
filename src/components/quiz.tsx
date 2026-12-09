"use client";

import { useState } from "react";
import { CheckCircle2, Circle, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import type { GradingMethod, Question, QuestionType, QuizSettings } from "@/lib/mock/types";

const GRADING_LABEL: Record<GradingMethod, string> = {
  highest: "ครั้งที่ได้คะแนนสูงสุด",
  last: "ครั้งล่าสุด",
  first: "ครั้งแรก",
  average: "คะแนนเฉลี่ยทุกครั้ง",
};
import { Badge, Card, Field, Modal, Segment, s } from "./ui";
import { QTYPE_LABEL, duration, parseDuration } from "@/lib/format";
import { newId } from "@/lib/store";
import { confirmDialog, toast } from "@/lib/alert";

// ---------------------------------------------------------------
// Question editor modal — ใช้ร่วมกัน: คำถามระหว่างวิดีโอ / คำถามท้ายบท / ข้อสอบท้ายคอร์ส / แบบทดสอบบทความ
// ---------------------------------------------------------------
export function blankQuestion(type: QuestionType = "MULTIPLE_CHOICE", atSeconds?: number): Question {
  const id = newId("q");
  return {
    id,
    type,
    text: "",
    score: type === "FREE_TEXT" ? 5 : 1,
    atSeconds,
    options:
      type === "MULTIPLE_CHOICE"
        ? [0, 1, 2, 3].map((i) => ({ id: `${id}-o${i}`, text: "", isCorrect: i === 0 }))
        : type === "TRUE_FALSE"
          ? [
              { id: `${id}-t`, text: "ถูก", isCorrect: true },
              { id: `${id}-f`, text: "ผิด", isCorrect: false },
            ]
          : [],
  };
}

export function QuestionModal({
  initial,
  withTime,
  maxSeconds,
  onSave,
  onClose,
}: {
  initial: Question;
  withTime?: boolean;
  maxSeconds?: number;
  onSave: (q: Question) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState<Question>(initial);
  const [timeText, setTimeText] = useState(duration(initial.atSeconds ?? 0));

  const setType = (type: QuestionType) => {
    const b = blankQuestion(type, q.atSeconds);
    setQ({ ...b, id: q.id, text: q.text });
  };
  const setCorrect = (oid: string) => setQ({ ...q, options: q.options.map((o) => ({ ...o, isCorrect: o.id === oid })) });

  const save = () => {
    if (!q.text.trim()) return toast("กรุณากรอกคำถาม", "warning");
    if (q.type === "MULTIPLE_CHOICE" && q.options.some((o) => !o.text.trim())) return toast("กรุณากรอกตัวเลือกให้ครบ", "warning");
    const at = withTime ? parseDuration(timeText) : undefined;
    if (withTime && maxSeconds && at! > maxSeconds) return toast("เวลาเกินความยาววิดีโอ", "warning");
    onSave({ ...q, atSeconds: at });
  };

  return (
    <Modal
      title={initial.text ? "แก้ไขคำถาม" : "เพิ่มคำถาม"}
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} onClick={onClose} type="button">ยกเลิก</button>
          <button className={s.primary} onClick={save} type="button">บันทึกคำถาม</button>
        </>
      }
    >
      <div className={s.stack}>
        <div className={s.between}>
          <Segment<QuestionType>
            value={q.type}
            onChange={setType}
            options={(Object.keys(QTYPE_LABEL) as QuestionType[]).map((t) => ({ id: t, label: QTYPE_LABEL[t] }))}
          />
          <div className={s.row}>
            {withTime && (
              <Field label="แสดงที่เวลา" hint="(นาที:วินาที)">
                <input style={{ width: 110 }} value={timeText} onChange={(e) => setTimeText(e.target.value)} placeholder="05:30" />
              </Field>
            )}
            <Field label="คะแนน">
              <input type="number" min={0} style={{ width: 90 }} value={q.score} onChange={(e) => setQ({ ...q, score: Number(e.target.value) })} />
            </Field>
          </div>
        </div>
        <Field label="คำถาม">
          <textarea value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} placeholder="พิมพ์คำถาม..." />
        </Field>

        {q.type === "MULTIPLE_CHOICE" && (
          <div className={s.stack}>
            <span className={s.muted}>ตัวเลือก (คลิกวงกลมเพื่อเลือกคำตอบที่ถูก)</span>
            {q.options.map((o, i) => (
              <div key={o.id} className={s.row} style={{ flexWrap: "nowrap" }}>
                <button className={s.iconBtn} type="button" onClick={() => setCorrect(o.id)} title="ตั้งเป็นคำตอบที่ถูก">
                  {o.isCorrect ? <CheckCircle2 size={20} color="#2f7d5b" /> : <Circle size={20} />}
                </button>
                <input
                  className={s.input}
                  value={o.text}
                  placeholder={`ตัวเลือก ${i + 1}`}
                  onChange={(e) => setQ({ ...q, options: q.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })}
                />
                <button
                  className={`${s.iconBtn} ${s.dangerIcon}`}
                  type="button"
                  disabled={q.options.length <= 2}
                  onClick={() => setQ({ ...q, options: q.options.filter((x) => x.id !== o.id) })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              className={s.addBar}
              type="button"
              onClick={() => setQ({ ...q, options: [...q.options, { id: newId("o"), text: "", isCorrect: false }] })}
            >
              <Plus size={16} /> เพิ่มตัวเลือก
            </button>
          </div>
        )}

        {q.type === "TRUE_FALSE" && (
          <div className={s.row}>
            <span className={s.muted}>คำตอบที่ถูก:</span>
            <Segment
              value={q.options.find((o) => o.isCorrect)?.id ?? ""}
              onChange={setCorrect}
              options={q.options.map((o) => ({ id: o.id, label: o.text }))}
            />
          </div>
        )}

        {q.type === "FREE_TEXT" && (
          <div className={s.notice}>
            คำถามแบบเขียนตอบจะไม่ถูกตรวจอัตโนมัติ — คำตอบของผู้เรียนจะเข้าคิว <b>“ตรวจข้อสอบ”</b> ให้เจ้าหน้าที่ให้คะแนน
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------
// Question list
// ---------------------------------------------------------------
export function QuestionList({
  questions,
  onChange,
  withTime,
  maxSeconds,
  emptyText = "ยังไม่มีคำถาม",
  onSeek,
}: {
  questions: Question[];
  onChange: (qs: Question[]) => void;
  withTime?: boolean;
  maxSeconds?: number;
  emptyText?: string;
  onSeek?: (sec: number) => void;
}) {
  const [editing, setEditing] = useState<Question | null>(null);
  const sorted = withTime ? [...questions].sort((a, b) => (a.atSeconds ?? 0) - (b.atSeconds ?? 0)) : questions;

  const remove = async (id: string) => {
    if (await confirmDialog("ลบคำถามนี้?", undefined, true)) onChange(questions.filter((q) => q.id !== id));
  };

  return (
    <div className={s.stack}>
      {sorted.length === 0 && <div className={`${s.empty} ${s.center}`} style={{ padding: "1.25rem" }}>{emptyText}</div>}
      {sorted.map((q, i) => (
        <div key={q.id} className={s.questionCard}>
          <div className={s.between} style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <div className={s.row} style={{ marginBottom: 4 }}>
                <span className={s.strong}>ข้อ {i + 1}</span>
                <Badge tone={q.type === "FREE_TEXT" ? "warning" : "brand"}>{QTYPE_LABEL[q.type]}</Badge>
                {withTime && (
                  <button type="button" className={`${s.badge} ${s.info}`} style={{ border: 0, cursor: "pointer" }} onClick={() => onSeek?.(q.atSeconds ?? 0)}>
                    ⏱ {duration(q.atSeconds ?? 0)}
                  </button>
                )}
                <span className={s.tiny}>{q.score} คะแนน</span>
              </div>
              <div>{q.text}</div>
              {q.options.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  {q.options.map((o) => (
                    <div key={o.id} className={`${s.optionLine} ${o.isCorrect ? s.correct : ""}`}>
                      {o.isCorrect ? <CheckCircle2 size={15} /> : <Circle size={15} color="#c9c4a8" />} {o.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className={s.actions}>
              <button className={s.iconBtn} type="button" onClick={() => setEditing(q)} title="แก้ไข"><Pencil size={16} /></button>
              <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => remove(q.id)} title="ลบ"><Trash2 size={16} /></button>
            </div>
          </div>
        </div>
      ))}
      {editing && (
        <QuestionModal
          initial={editing}
          withTime={withTime}
          maxSeconds={maxSeconds}
          onClose={() => setEditing(null)}
          onSave={(nq) => {
            onChange(questions.map((x) => (x.id === nq.id ? nq : x)));
            setEditing(null);
            toast("บันทึกคำถามแล้ว");
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------
// CSV import modal
// ---------------------------------------------------------------
const CSV_SAMPLE = `type,question,option1,option2,option3,option4,correct,score
MULTIPLE_CHOICE,ยาใดเป็นยากลุ่ม ACEI?,Enalapril,Losartan,Amlodipine,HCTZ,1,1
TRUE_FALSE,Metformin ทำให้น้ำตาลต่ำบ่อย,,,,,ผิด,1
FREE_TEXT,อธิบายการให้คำปรึกษาผู้ป่วยเบาหวาน,,,,,,5`;

export function CsvImportModal({ onImport, onClose }: { onImport: (qs: Question[]) => void; onClose: () => void }) {
  const [text, setText] = useState(CSV_SAMPLE);
  const parsed = parseCsv(text);
  return (
    <Modal
      title="นำเข้าคำถามจาก CSV"
      onClose={onClose}
      wide
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" disabled={!parsed.length} onClick={() => onImport(parsed)}>
            นำเข้า {parsed.length} ข้อ
          </button>
        </>
      }
    >
      <div className={s.stack}>
        <div className={s.dropzone} onClick={() => toast("เลือกไฟล์ CSV (mockup — แก้ข้อความด้านล่างแทน)", "info")}>
          <FileUp size={22} /> <div>ลากไฟล์ .csv มาวาง หรือคลิกเพื่อเลือกไฟล์</div>
          <div className={s.tiny}>คอลัมน์: type, question, option1-4, correct, score</div>
        </div>
        <Field label="ข้อมูล CSV (ตัวอย่าง)">
          <textarea className={s.mono} style={{ minHeight: 120 }} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <span className={s.muted}>ตัวอย่างผลการนำเข้า ({parsed.length} ข้อ)</span>
        {parsed.map((q, i) => (
          <div key={i} className={s.row}>
            <Badge tone="brand">{QTYPE_LABEL[q.type]}</Badge> {q.text}
          </div>
        ))}
      </div>
    </Modal>
  );
}

function parseCsv(text: string): Question[] {
  return text
    .split("\n")
    .slice(1)
    .map((l) => l.split(","))
    .filter((c) => c.length >= 2 && c[1].trim())
    .map(([type, question, o1, o2, o3, o4, correct, score]) => {
      const t = (["MULTIPLE_CHOICE", "TRUE_FALSE", "FREE_TEXT"].includes(type?.trim()) ? type.trim() : "MULTIPLE_CHOICE") as QuestionType;
      const q = blankQuestion(t);
      q.text = question.trim();
      q.score = Number(score) || q.score;
      if (t === "MULTIPLE_CHOICE") {
        const opts = [o1, o2, o3, o4].filter((o) => o && o.trim());
        q.options = opts.map((o, i) => ({ id: `${q.id}-o${i}`, text: o.trim(), isCorrect: i + 1 === Number(correct) }));
      }
      if (t === "TRUE_FALSE") {
        const isTrue = correct?.trim() === "ถูก";
        q.options = q.options.map((o) => ({ ...o, isCorrect: (o.text === "ถูก") === isTrue }));
      }
      return q;
    });
}

// ---------------------------------------------------------------
// Quiz editor (settings + question list) — ใช้กับข้อสอบท้ายคอร์ส / คำถามท้ายบท / แบบทดสอบบทความ
// ---------------------------------------------------------------
export function QuizEditor({
  title,
  sub,
  quiz,
  onChange,
  showTimeLimit = true,
  emptyAction,
}: {
  title: string;
  sub?: string;
  quiz: QuizSettings | null;
  onChange: (q: QuizSettings | null) => void;
  showTimeLimit?: boolean;
  emptyAction?: string;
}) {
  const [adding, setAdding] = useState<Question | null>(null);
  const [csv, setCsv] = useState(false);

  if (!quiz) {
    return (
      <Card title={title} sub={sub}>
        <div className={`${s.empty} ${s.center}`} style={{ padding: "1.5rem" }}>
          <p className={s.muted}>ยังไม่ได้เปิดใช้แบบทดสอบ</p>
          <button
            className={s.primary}
            type="button"
            onClick={() => onChange({ passPercent: 70, maxAttempts: 3, timeLimitMinutes: null, questions: [] })}
          >
            <Plus size={16} /> {emptyAction ?? "สร้างแบบทดสอบ"}
          </button>
        </div>
      </Card>
    );
  }

  const total = quiz.questions.reduce((a, q) => a + q.score, 0);
  const free = quiz.questions.filter((q) => q.type === "FREE_TEXT").length;

  return (
    <>
      <Card
        title={title}
        sub={sub}
        actions={
          <button
            className={`${s.danger} ${s.small}`}
            type="button"
            onClick={async () => (await confirmDialog("ปิดใช้แบบทดสอบนี้?", "คำถามทั้งหมดจะถูกลบ", true)) && onChange(null)}
          >
            ปิดใช้แบบทดสอบ
          </button>
        }
      >
        <div className={s.grid3}>
          <Field label="เกณฑ์ผ่าน (%)">
            <input type="number" min={0} max={100} value={quiz.passPercent} onChange={(e) => onChange({ ...quiz, passPercent: Number(e.target.value) })} />
          </Field>
          <Field label="จำนวนครั้งที่ทำได้">
            <select
              value={quiz.maxAttempts ?? ""}
              onChange={(e) => onChange({ ...quiz, maxAttempts: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">ไม่จำกัด</option>
              {[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n} ครั้ง</option>)}
            </select>
          </Field>
          {showTimeLimit && (
            <Field label="เวลาทำข้อสอบ">
              <select
                value={quiz.timeLimitMinutes ?? ""}
                onChange={(e) => onChange({ ...quiz, timeLimitMinutes: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">ไม่จำกัด</option>
                {[15, 30, 45, 60, 90].map((n) => <option key={n} value={n}>{n} นาที</option>)}
              </select>
            </Field>
          )}
          {quiz.maxAttempts !== 1 && (
            <Field label="ทำหลายครั้ง นับคะแนนครั้งไหน">
              <select value={quiz.gradingMethod ?? "highest"} onChange={(e) => onChange({ ...quiz, gradingMethod: e.target.value as GradingMethod })}>
                {(Object.keys(GRADING_LABEL) as GradingMethod[]).map((k) => <option key={k} value={k}>{GRADING_LABEL[k]}</option>)}
              </select>
            </Field>
          )}
        </div>
        <div className={s.row} style={{ marginTop: "0.8rem", gap: "1.25rem" }}>
          <label className={s.check}>
            <input type="checkbox" checked={quiz.shuffleQuestions ?? false} onChange={(e) => onChange({ ...quiz, shuffleQuestions: e.target.checked })} />
            สลับลำดับข้อ (แต่ละคนเห็นข้อเรียงไม่เหมือนกัน)
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={quiz.shuffleOptions ?? false} onChange={(e) => onChange({ ...quiz, shuffleOptions: e.target.checked })} />
            สลับตัวเลือก ก ข ค ง
          </label>
        </div>
        <div className={s.row} style={{ marginTop: "0.8rem" }}>
          <Badge tone="brand">{quiz.questions.length} ข้อ</Badge>
          <Badge tone="info">คะแนนเต็ม {total}</Badge>
          <Badge tone="success">ผ่านเมื่อได้ ≥ {Math.ceil((total * quiz.passPercent) / 100)} คะแนน</Badge>
          {quiz.maxAttempts !== 1 && <Badge tone="muted">นับ{GRADING_LABEL[quiz.gradingMethod ?? "highest"]}</Badge>}
          {(quiz.shuffleQuestions || quiz.shuffleOptions) && <Badge tone="muted">สลับ{quiz.shuffleQuestions ? "ข้อ" : ""}{quiz.shuffleQuestions && quiz.shuffleOptions ? " + " : ""}{quiz.shuffleOptions ? "ตัวเลือก" : ""}</Badge>}
          {free > 0 && <Badge tone="warning">มีข้อเขียน {free} ข้อ → ต้องตรวจโดยเจ้าหน้าที่</Badge>}
        </div>
      </Card>

      <Card
        title="คำถาม"
        actions={
          <>
            <button className={s.ghost} type="button" onClick={() => setCsv(true)}><FileUp size={16} /> นำเข้า CSV</button>
            <button className={s.primary} type="button" onClick={() => setAdding(blankQuestion())}><Plus size={16} /> เพิ่มคำถาม</button>
          </>
        }
      >
        <QuestionList questions={quiz.questions} onChange={(qs) => onChange({ ...quiz, questions: qs })} emptyText="ยังไม่มีคำถาม — เพิ่มคำถามหรือนำเข้าจาก CSV" />
      </Card>

      {adding && (
        <QuestionModal
          initial={adding}
          onClose={() => setAdding(null)}
          onSave={(q) => {
            onChange({ ...quiz, questions: [...quiz.questions, q] });
            setAdding(null);
            toast("เพิ่มคำถามแล้ว");
          }}
        />
      )}
      {csv && (
        <CsvImportModal
          onClose={() => setCsv(false)}
          onImport={(qs) => {
            onChange({ ...quiz, questions: [...quiz.questions, ...qs] });
            setCsv(false);
            toast(`นำเข้า ${qs.length} ข้อแล้ว`);
          }}
        />
      )}
    </>
  );
}
