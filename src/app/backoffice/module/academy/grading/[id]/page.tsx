"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { Badge, Card, Field, Page, PageHeader, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { dateTh, QTYPE_LABEL } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";
import { applyGradingResult } from "@/web/learner";

const A = "/backoffice/module/academy";

export default function GradeAttemptPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [attempts, setAttempts] = useStore("gradingAttempts");
  const [pharmacists] = useStore("pharmacists");
  const a = attempts.find((x) => x.id === id);
  const [scores, setScores] = useState<Record<string, { score: string; feedback: string }>>(() =>
    Object.fromEntries((a?.answers ?? []).filter((x) => x.type === "FREE_TEXT").map((x) => [x.id, { score: x.score?.toString() ?? "", feedback: x.feedback ?? "" }])),
  );

  if (!a) return <Page><PageHeader title="ไม่พบรายการ" crumbs={[{ label: "ตรวจข้อสอบ", href: `${A}/grading` }]} /></Page>;
  const p = pharmacists.find((x) => x.id === a.pharmacistId);
  const readOnly = a.status === "graded";

  const max = a.answers.reduce((n, x) => n + x.maxScore, 0);
  const got = a.answers.reduce((n, x) => n + (x.type === "FREE_TEXT" ? Number(scores[x.id]?.score || 0) : x.autoScore ?? 0), 0);
  const percent = Math.round((got / max) * 100);
  const passed = percent >= a.passPercent;
  const missing = a.answers.filter((x) => x.type === "FREE_TEXT" && scores[x.id]?.score === "").length;

  const submit = async () => {
    if (missing) return toast(`ยังไม่ได้ให้คะแนน ${missing} ข้อ`, "warning");
    const over = a.answers.find((x) => x.type === "FREE_TEXT" && Number(scores[x.id].score) > x.maxScore);
    if (over) return toast("คะแนนเกินคะแนนเต็มของข้อ", "warning");
    if (!(await confirmDialog("ยืนยันผลการตรวจ?", `คะแนน ${got}/${max} (${percent}%) — ${passed ? "ผ่าน" : "ไม่ผ่าน"}${passed ? " ระบบจะออกใบรับรองและหน่วยกิตให้อัตโนมัติ" : ""}`))) return;
    setAttempts((l) =>
      l.map((x) =>
        x.id === a.id
          ? { ...x, status: "graded", gradedAt: new Date().toISOString(), answers: x.answers.map((ans) => (ans.type === "FREE_TEXT" ? { ...ans, score: Number(scores[ans.id].score), feedback: scores[ans.id].feedback } : ans)) }
          : x,
      ),
    );
    applyGradingResult(a, got, max);
    toast("บันทึกผลการตรวจแล้ว");
    router.push(`${A}/grading`);
  };

  return (
    <Page wide>
      <PageHeader title="ตรวจข้อสอบ" subtitle={a.title} crumbs={[{ label: "ตรวจข้อสอบ", href: `${A}/grading` }, { label: p?.name ?? "" }]} />
      <div className={s.grid21}>
        <div>
          {a.answers.map((ans, i) => (
            <Card
              key={ans.id}
              title={`ข้อ ${i + 1}`}
              actions={
                <div className={s.row}>
                  <Badge tone={ans.type === "FREE_TEXT" ? "warning" : "brand"}>{QTYPE_LABEL[ans.type]}</Badge>
                  <Badge tone="muted">เต็ม {ans.maxScore}</Badge>
                </div>
              }
            >
              <p style={{ marginTop: 0 }} className={s.strong}>{ans.questionText}</p>
              {ans.type !== "FREE_TEXT" ? (
                <>
                  {ans.options?.map((o) => {
                    const chosen = o.id === ans.answerText;
                    return (
                      <div key={o.id} className={`${s.optionLine} ${o.isCorrect ? s.correct : ""}`}>
                        {chosen ? (o.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} color="#b91c1c" />) : <Circle size={16} color="#c9c4a8" />}
                        {o.text} {chosen && <span className={s.tiny}>(คำตอบผู้สอบ)</span>} {o.isCorrect && <span className={s.tiny}>✓ เฉลย</span>}
                      </div>
                    );
                  })}
                  <div className={s.tiny} style={{ marginTop: 6 }}>ตรวจอัตโนมัติ: {ans.autoScore}/{ans.maxScore} คะแนน</div>
                </>
              ) : (
                <div className={s.stack}>
                  <div className={s.questionCard}>
                    <div className={s.tiny}>คำตอบของผู้สอบ</div>
                    {ans.answerText}
                  </div>
                  {ans.modelAnswer && <div className={s.notice}>แนวคำตอบ: {ans.modelAnswer}</div>}
                  <div className={s.row} style={{ alignItems: "flex-end", flexWrap: "nowrap" }}>
                    <Field label={`คะแนน (0-${ans.maxScore})`}>
                      <input type="number" min={0} max={ans.maxScore} style={{ width: 110 }} disabled={readOnly} value={scores[ans.id]?.score ?? ""} onChange={(e) => setScores({ ...scores, [ans.id]: { ...scores[ans.id], score: e.target.value } })} />
                    </Field>
                    <div style={{ flex: 1 }}>
                      <Field label="ความเห็นถึงผู้สอบ">
                        <input disabled={readOnly} value={scores[ans.id]?.feedback ?? ""} onChange={(e) => setScores({ ...scores, [ans.id]: { ...scores[ans.id], feedback: e.target.value } })} />
                      </Field>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
        <div style={{ position: "sticky", top: 90 }}>
          <Card title="ผู้สอบ">
            <dl className={s.kv} style={{ gridTemplateColumns: "100px 1fr" }}>
              <dt>ชื่อ</dt><dd>{p?.name}</dd>
              <dt>เลข ภ.</dt><dd className={s.mono}>{p?.license}</dd>
              <dt>อีเมล</dt><dd>{p?.email}</dd>
              <dt>ส่งเมื่อ</dt><dd>{dateTh(a.submittedAt, true)}</dd>
              {a.gradedAt && <><dt>ตรวจเมื่อ</dt><dd>{dateTh(a.gradedAt, true)}</dd></>}
            </dl>
          </Card>
          <Card title="สรุปคะแนน">
            <div className={s.center}>
              <div style={{ fontSize: "2.2rem", fontWeight: 600, color: "#3f462c" }}>{got} / {max}</div>
              <div className={s.muted}>{percent}% · เกณฑ์ผ่าน {a.passPercent}%</div>
              <div style={{ margin: "0.8rem 0" }}>{passed ? <Badge tone="success">ผ่าน</Badge> : <Badge tone="danger">ไม่ผ่าน</Badge>}</div>
              {missing > 0 && !readOnly && <div className={s.tiny}>ยังไม่ได้ให้คะแนน {missing} ข้อ</div>}
            </div>
            {!readOnly && <button className={s.primary} type="button" style={{ width: "100%", marginTop: 8 }} onClick={submit}>บันทึกผลการตรวจ</button>}
          </Card>
        </div>
      </div>
    </Page>
  );
}
