"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Circle, Eye, FileText, Pause, Play, Plus, Trash2, Upload } from "lucide-react";
import type { Lesson, Question } from "@/lib/mock/types";
import { Badge, Card, Field, Modal, Page, PageHeader, s } from "@/components/ui";
import { RichTextEditor } from "@/components/rich-text";
import { LINK_KIND_LABEL, detectLinkKind, lessonHasContent, videoRules } from "@/lib/rules";
import { dateTh } from "@/lib/format";
import { QuestionList, QuestionModal, QuizEditor, blankQuestion } from "@/components/quiz";
import { useStore, newId } from "@/lib/store";
import { duration } from "@/lib/format";
import { confirmDialog, infoList, toast } from "@/lib/alert";
import Link from "next/link";

const A = "/backoffice/module/academy";

export default function LessonEditorPage() {
  const { id, lessonId } = useParams<{ id: string; lessonId: string }>();
  const [courses, setCourses] = useStore("courses");
  const [videos] = useStore("videos");
  const course = courses.find((c) => c.id === id);
  const lesson = course?.lessons.find((l) => l.id === lessonId);

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [popup, setPopup] = useState<Question | null>(null);
  const [adding, setAdding] = useState<Question | null>(null);
  const shown = useRef<Set<string>>(new Set());
  const trackRef = useRef<HTMLDivElement>(null);

  const video = videos.find((v) => v.id === lesson?.videoId);
  const total = video?.durationSec ?? 0;
  const vr = videoRules(lesson ?? {});

  // จำลองการเล่นวิดีโอ (เร็ว x20) เพื่อพรีวิวว่าคำถามเด้งขึ้นตอนไหน
  useEffect(() => {
    if (!playing || !lesson) return;
    const t = setInterval(() => {
      setTime((prev) => {
        const next = Math.min(total, prev + 20);
        const hit = lesson.videoQuestions.find((q) => (q.atSeconds ?? 0) > prev && (q.atSeconds ?? 0) <= next && !shown.current.has(q.id));
        if (hit) {
          shown.current.add(hit.id);
          setPopup(hit);
          setPlaying(false);
          return hit.atSeconds ?? next;
        }
        if (next >= total) setPlaying(false);
        return next;
      });
    }, 250);
    return () => clearInterval(t);
  }, [playing, lesson, total]);

  if (!course || !lesson) return <Page><PageHeader title="ไม่พบบทเรียน" crumbs={[{ label: "คอร์สเรียน", href: `${A}/courses` }]} /></Page>;

  const idx = course.lessons.findIndex((l) => l.id === lesson.id);
  const update = (patch: Partial<Lesson>) =>
    setCourses((list) =>
      list.map((c) => (c.id === course.id ? { ...c, updatedAt: new Date().toISOString(), lessons: c.lessons.map((l) => (l.id === lesson.id ? { ...l, ...patch } : l)) } : c)),
    );

  if (lesson.type === "link") {
    return <LinkLessonEditor courseId={course.id} courseTitle={course.title} lesson={lesson} idx={idx} update={update} />;
  }

  if (lesson.type === "article") {
    return <ArticleLessonEditor courseId={course.id} courseTitle={course.title} lesson={lesson} idx={idx} update={update} />;
  }

  const seek = (sec: number) => {
    setTime(Math.max(0, Math.min(total, sec)));
    setPopup(null);
    shown.current = new Set(lesson.videoQuestions.filter((q) => (q.atSeconds ?? 0) < sec).map((q) => q.id));
  };
  const onTrackClick = (e: React.MouseEvent) => {
    const r = trackRef.current!.getBoundingClientRect();
    seek(Math.round(((e.clientX - r.left) / r.width) * total));
  };
  const pct = (sec: number) => (total ? (sec / total) * 100 : 0);

  return (
    <Page wide>
      <PageHeader
        title={`บทที่ ${idx + 1}: แก้ไขบทเรียน`}
        subtitle="ตั้งค่าวิดีโอ คำถามระหว่างวิดีโอ เอกสาร และคำถามท้ายบท — บันทึกอัตโนมัติ"
        crumbs={[
          { label: "คอร์สเรียน", href: `${A}/courses` },
          { label: course.title, href: `${A}/courses/${course.id}?tab=lessons` },
          { label: `บทที่ ${idx + 1}` },
        ]}
      />

      <div className={s.grid21}>
        <div>
          <Card title="วิดีโอและคำถามระหว่างวิดีโอ" sub="คลิกบนแถบเวลาเพื่อเลื่อน แล้วกด “เพิ่มคำถามที่เวลานี้” — กดเล่นเพื่อพรีวิวมุมมองผู้เรียน">
            <div className={s.player}>
              {video ? (
                <div className={s.center}>
                  <div style={{ fontSize: "2.2rem" }}>🎬</div>
                  <div>{video.name}</div>
                  <div className={s.tiny} style={{ color: "#a8a488" }}>Vimeo #{video.resourceId} (mock player)</div>
                </div>
              ) : (
                <div>ยังไม่ได้เลือกวิดีโอ — เลือกจากคลังทางขวา</div>
              )}
              {popup && (
                <div className={s.popQuestion}>
                  <div className={s.row} style={{ marginBottom: 6 }}>
                    <Badge tone="warning">คำถามระหว่างวิดีโอ · {duration(popup.atSeconds ?? 0)}</Badge>
                    <span className={s.tiny}>วิดีโอหยุดจนกว่าผู้เรียนจะตอบ</span>
                  </div>
                  <div className={s.strong} style={{ marginBottom: 8 }}>{popup.text}</div>
                  {popup.type === "FREE_TEXT" ? (
                    <textarea className={s.input} placeholder="พิมพ์คำตอบ..." />
                  ) : (
                    popup.options.map((o) => (
                      <div key={o.id} className={s.optionLine}>
                        <Circle size={15} /> {o.text}
                      </div>
                    ))
                  )}
                  <div className={s.row} style={{ justifyContent: "flex-end", marginTop: 10 }}>
                    <button className={s.primary} type="button" onClick={() => { setPopup(null); setPlaying(true); }}>ส่งคำตอบและเล่นต่อ</button>
                  </div>
                </div>
              )}
              {video && (
                <div className={s.playerBar}>
                  <button className={s.iconBtn} style={{ color: "white" }} type="button" onClick={() => { if (time >= total) seek(0); setPlaying((p) => !p); }}>
                    {playing ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                  <span>{duration(time)} / {duration(total)}</span>
                  <span style={{ marginLeft: "auto", opacity: 0.85 }}>
                    {vr.preventSkip ? "🔒 ห้ามกรอ · " : ""}จบเมื่อดู {vr.minWatchPercent}% · พรีวิวเร็ว ×20
                  </span>
                </div>
              )}
            </div>

            {video && (
              <>
                <div className={s.timeline}>
                  <div className={s.timelineTrack} ref={trackRef} onClick={onTrackClick}>
                    <div className={s.timelineFill} style={{ width: `${pct(time)}%` }} />
                  </div>
                  <div className={s.playhead} style={{ left: `${pct(time)}%` }} />
                  {lesson.videoQuestions.map((q, i) => (
                    <button
                      key={q.id}
                      type="button"
                      className={`${s.marker} ${popup?.id === q.id ? s.markerOn : ""}`}
                      style={{ left: `${pct(q.atSeconds ?? 0)}%` }}
                      onClick={() => seek(q.atSeconds ?? 0)}
                      title={`${duration(q.atSeconds ?? 0)} — ${q.text}`}
                    >
                      <span className={s.markerDot}>{i + 1}</span>
                    </button>
                  ))}
                </div>
                <div className={s.between}>
                  <span className={s.muted}>ตำแหน่งปัจจุบัน: <b>{duration(time)}</b> · คำถาม {lesson.videoQuestions.length} ข้อ</span>
                  <button className={s.primary} type="button" onClick={() => setAdding(blankQuestion("MULTIPLE_CHOICE", time))}>
                    <Plus size={16} /> เพิ่มคำถามที่เวลา {duration(time)}
                  </button>
                </div>
              </>
            )}
          </Card>

          <Card title="รายการคำถามระหว่างวิดีโอ" sub="เรียงตามเวลา — คลิกเวลาเพื่อเลื่อนไปยังจุดนั้น">
            <QuestionList
              questions={lesson.videoQuestions}
              onChange={(qs) => update({ videoQuestions: qs })}
              withTime
              maxSeconds={total}
              onSeek={seek}
              emptyText="ยังไม่มีคำถาม interactive"
            />
          </Card>

          <QuizEditor
            title="คำถามท้ายบท"
            sub="ทำหลังดูวิดีโอจบ — ต้องผ่านจึงจะไปบทถัดไปได้"
            quiz={lesson.quiz}
            onChange={(quiz) => update({ quiz })}
            showTimeLimit={false}
            emptyAction="เพิ่มคำถามท้ายบท"
          />
        </div>

        <div>
          <Card title="กติกาการดูวิดีโอ" sub="ใช้ตัดสินว่าผู้เรียนดูบทนี้จบหรือยัง">
            <div className={s.stack}>
              <Field label="นับว่าดูจบเมื่อดูถึง">
                <select value={vr.minWatchPercent} onChange={(e) => update({ minWatchPercent: Number(e.target.value) })}>
                  {[100, 95, 90, 80, 70, 50].map((n) => <option key={n} value={n}>{n}% ของความยาววิดีโอ</option>)}
                </select>
              </Field>
              <label className={s.check}>
                <input type="checkbox" checked={vr.preventSkip} onChange={(e) => update({ preventSkip: e.target.checked })} />
                ห้ามกรอข้าม (เลื่อนไปข้างหน้าเกินจุดที่ดูแล้วไม่ได้)
              </label>
              <label className={s.check}>
                <input type="checkbox" checked={vr.resumePlayback} onChange={(e) => update({ resumePlayback: e.target.checked })} />
                ดูต่อจากจุดเดิมเมื่อกลับมาเรียน
              </label>
              <p className={s.tiny} style={{ margin: 0 }}>ค่าเริ่มต้น: ดูครบ 100% + ห้ามกรอ + ดูต่อจากจุดเดิม (แบบเดียวกับระบบเดิม)</p>
            </div>
          </Card>
          <Card title="ข้อมูลบทเรียน">
            <div className={s.stack}>
              <Field label="ชื่อบทเรียน"><input value={lesson.title} onChange={(e) => update({ title: e.target.value })} /></Field>
              <Field label="คำอธิบาย"><textarea value={lesson.description} onChange={(e) => update({ description: e.target.value })} /></Field>
              <Field label="วิดีโอจากคลัง">
                <select value={lesson.videoId ?? ""} onChange={(e) => {
                  if (!e.target.value && course.status === "published") {
                    infoList("คอร์สนี้เผยแพร่อยู่", ["ทุกบทเรียนต้องมีวิดีโอที่พร้อมใช้งาน"], "ถ้าต้องการเอาวิดีโอออก ให้ยกเลิกเผยแพร่คอร์สก่อน");
                    return;
                  }
                  update({ videoId: e.target.value || null });
                  seek(0);
                }}>
                  <option value="">— ไม่มีวิดีโอ —</option>
                  {videos.filter((v) => v.status === "READY").map((v) => <option key={v.id} value={v.id}>{v.name} ({duration(v.durationSec)})</option>)}
                </select>
              </Field>
            </div>
          </Card>

          <Card
            title="เอกสารประกอบ"
            actions={
              <button
                className={`${s.ghost} ${s.small}`}
                type="button"
                onClick={() => {
                  update({ documents: [...lesson.documents, { id: newId("doc"), name: `เอกสารประกอบ_${lesson.documents.length + 1}.pdf`, sizeKb: 1200 + lesson.documents.length * 340 }] });
                  toast("อัปโหลดเอกสารแล้ว (mockup)");
                }}
              >
                <Upload size={14} /> อัปโหลด
              </button>
            }
          >
            {lesson.documents.length === 0 && <p className={s.muted}>ยังไม่มีเอกสาร (PDF, PPT, DOC)</p>}
            {lesson.documents.map((d) => (
              <div key={d.id} className={s.listItem}>
                <FileText size={18} color="#737300" />
                <div style={{ flex: 1 }}>
                  <div>{d.name}</div>
                  <div className={s.tiny}>{(d.sizeKb / 1024).toFixed(1)} MB</div>
                </div>
                <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => update({ documents: lesson.documents.filter((x) => x.id !== d.id) })}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </Card>

          <Card title="สรุปบทเรียน">
            <div className={s.stack}>
              <div className={s.between}><span>วิดีโอ</span>{video ? <Badge tone="success"><CheckCircle2 size={12} /> {duration(total)}</Badge> : <Badge tone="warning">ยังไม่เลือก</Badge>}</div>
              <div className={s.between}><span>คำถามระหว่างวิดีโอ</span><b>{lesson.videoQuestions.length}</b></div>
              <div className={s.between}><span>คำถามท้ายบท</span><b>{lesson.quiz ? `${lesson.quiz.questions.length} ข้อ` : "—"}</b></div>
              <div className={s.between}><span>เอกสาร</span><b>{lesson.documents.length}</b></div>
            </div>
          </Card>
        </div>
      </div>

      {adding && (
        <QuestionModal
          initial={adding}
          withTime
          maxSeconds={total}
          onClose={() => setAdding(null)}
          onSave={(q) => {
            update({ videoQuestions: [...lesson.videoQuestions, q] });
            setAdding(null);
            toast("เพิ่มคำถามแล้ว");
          }}
        />
      )}
    </Page>
  );
}

// ---------------------------------------------------------------
// บทเรียนแบบบทความ — อ่านเนื้อหาบนหน้าเว็บ + คำถามท้ายบท (ไม่มีวิดีโอ / คำถามระหว่างดู)
// ---------------------------------------------------------------
function ArticleLessonEditor({
  courseId,
  courseTitle,
  lesson,
  idx,
  update,
}: {
  courseId: string;
  courseTitle: string;
  lesson: Lesson;
  idx: number;
  update: (patch: Partial<Lesson>) => void;
}) {
  const [preview, setPreview] = useState(false);
  const [articles] = useStore("articles");
  const linked = articles.find((a) => a.id === lesson.articleId) ?? null;
  const bodyHtml = linked ? linked.content : lesson.content ?? "";
  const hasContent = linked ? true : lessonHasContent(lesson.content);
  const [picking, setPicking] = useState(false);

  const copyToLesson = async () => {
    if (!linked) return;
    if (!(await confirmDialog("คัดลอกเนื้อหามาแก้ในบทเรียนนี้?", "หลังคัดลอก บทเรียนจะไม่เปลี่ยนตามบทความต้นฉบับอีก"))) return;
    update({ articleId: null, content: linked.content });
    toast("คัดลอกเนื้อหามาแล้ว — แก้ไขได้เลย");
  };
  const copyTest = async () => {
    if (!linked?.test?.questions.length) return toast("บทความนี้ไม่มีแบบทดสอบ", "info");
    if (lesson.quiz?.questions.length && !(await confirmDialog("แทนที่คำถามท้ายบทเดิม?", undefined, true))) return;
    update({ quiz: { ...linked.test, maxAttempts: linked.test.maxAttempts, questions: linked.test.questions.map((q) => ({ ...q, id: newId("q") })) } });
    toast(`คัดลอกคำถาม ${linked.test.questions.length} ข้อมาแล้ว`);
  };
  return (
    <Page wide>
      <PageHeader
        title={`บทที่ ${idx + 1}: แก้ไขบทเรียน (บทความ)`}
        subtitle="เขียนเนื้อหาให้ผู้เรียนอ่าน และตั้งคำถามท้ายบท — บันทึกอัตโนมัติ"
        crumbs={[
          { label: "คอร์สเรียน", href: `${A}/courses` },
          { label: courseTitle, href: `${A}/courses/${courseId}?tab=lessons` },
          { label: `บทที่ ${idx + 1}` },
        ]}
        actions={<button className={s.ghost} type="button" onClick={() => setPreview(true)}><Eye size={16} /> พรีวิวมุมมองผู้เรียน</button>}
      />
      <div className={s.grid21}>
        <div>
          {linked ? (
            <Card
              title="เนื้อหาบทความ (ดึงจากบทความ)"
              sub={`ต้นฉบับ: ${linked.title} — แก้ที่บทความต้นฉบับแล้วบทเรียนนี้เปลี่ยนตาม`}
              actions={
                <>
                  <Link className={`${s.ghost} ${s.small}`} href={`${A}/articles/${linked.id}`}>แก้ไขบทความต้นฉบับ</Link>
                  <button className={`${s.ghost} ${s.small}`} type="button" onClick={() => setPicking(true)}>เปลี่ยนบทความ</button>
                  <button className={`${s.ghost} ${s.small}`} type="button" onClick={copyToLesson}>คัดลอกมาแก้เอง</button>
                </>
              }
            >
              {linked.status !== "published" && <div className={s.notice} style={{ marginBottom: 10 }}>บทความต้นฉบับยังเป็น “{linked.status === "draft" ? "ฉบับร่าง" : "เก็บถาวร"}” — ผู้เรียนในคอร์สยังอ่านได้ตามปกติ</div>}
              <div className={`${s.linkedBox} ${s.articleBody}`} dangerouslySetInnerHTML={{ __html: linked.content }} />
            </Card>
          ) : (
            <Card
              title="เนื้อหาบทความ"
              sub="ผู้เรียนอ่านบนหน้าเว็บ แล้วกด “อ่านจบแล้ว” เพื่อไปทำคำถามท้ายบท"
              actions={<button className={`${s.ghost} ${s.small}`} type="button" onClick={() => setPicking(true)}>ดึงจากบทความที่มีอยู่</button>}
            >
              <RichTextEditor key={lesson.id + String(lesson.articleId)} value={lesson.content ?? ""} onChange={(html) => update({ content: html })} placeholder="เริ่มเขียนเนื้อหาบทเรียนที่นี่..." />
            </Card>
          )}
          {linked?.test?.questions.length ? (
            <div className={s.notice} style={{ marginBottom: "1.1rem" }}>
              บทความต้นฉบับมีแบบทดสอบ {linked.test.questions.length} ข้อ{" "}
              <button className={`${s.ghost} ${s.small}`} type="button" onClick={copyTest}>ใช้เป็นคำถามท้ายบท</button>
            </div>
          ) : null}
          <QuizEditor
            title="คำถามท้ายบท"
            sub="ทำหลังอ่านจบ — ต้องผ่านจึงจะไปบทถัดไปได้"
            quiz={lesson.quiz}
            onChange={(quiz) => update({ quiz })}
            showTimeLimit={false}
            emptyAction="เพิ่มคำถามท้ายบท"
          />
        </div>
        <div>
          <Card title="ข้อมูลบทเรียน">
            <div className={s.stack}>
              <Field label="ประเภท"><div><Badge tone="info">📄 บทความ</Badge></div></Field>
              <Field label="ชื่อบทเรียน"><input value={lesson.title} onChange={(e) => update({ title: e.target.value })} /></Field>
              <Field label="คำอธิบาย"><textarea value={lesson.description} onChange={(e) => update({ description: e.target.value })} /></Field>
              <Field label="เวลาอ่านโดยประมาณ (นาที)">
                <input type="number" min={1} value={lesson.readMinutes ?? 5} onChange={(e) => update({ readMinutes: Number(e.target.value) })} />
              </Field>
            </div>
          </Card>
          <Card
            title="เอกสารประกอบ"
            actions={
              <button
                className={`${s.ghost} ${s.small}`}
                type="button"
                onClick={() => {
                  update({ documents: [...lesson.documents, { id: newId("doc"), name: `เอกสารประกอบ_${lesson.documents.length + 1}.pdf`, sizeKb: 900 }] });
                  toast("อัปโหลดเอกสารแล้ว (mockup)");
                }}
              >
                <Upload size={14} /> อัปโหลด
              </button>
            }
          >
            {lesson.documents.length === 0 && <p className={s.muted}>ยังไม่มีเอกสาร (PDF, PPT, DOC)</p>}
            {lesson.documents.map((d) => (
              <div key={d.id} className={s.listItem}>
                <FileText size={18} color="#737300" />
                <div style={{ flex: 1 }}>{d.name}</div>
                <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => update({ documents: lesson.documents.filter((x) => x.id !== d.id) })}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </Card>
          <Card title="สรุปบทเรียน">
            <div className={s.stack}>
              <div className={s.between}><span>เนื้อหา</span>{hasContent ? <Badge tone="success"><CheckCircle2 size={12} /> มีแล้ว</Badge> : <Badge tone="warning">ยังไม่ได้เขียน</Badge>}</div>
              <div className={s.between}><span>คำถามท้ายบท</span><b>{lesson.quiz ? `${lesson.quiz.questions.length} ข้อ` : "—"}</b></div>
              <div className={s.between}><span>เอกสาร</span><b>{lesson.documents.length}</b></div>
            </div>
          </Card>
        </div>
      </div>

      {preview && (
        <Modal title={`พรีวิว — บทที่ ${idx + 1}: ${lesson.title}`} onClose={() => setPreview(false)} wide>
          <p className={s.tiny} style={{ marginTop: 0 }}>อ่านประมาณ {lesson.readMinutes ?? 5} นาที</p>
          <div className={s.articleBody} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
          <div className={s.between} style={{ marginTop: 16 }}>
            <span className={s.muted}>{lesson.quiz?.questions.length ? `ต่อไป: คำถามท้ายบท ${lesson.quiz.questions.length} ข้อ` : "ไม่มีคำถามท้ายบท"}</span>
            <button className={s.primary} type="button" onClick={() => setPreview(false)}>อ่านจบแล้ว</button>
          </div>
        </Modal>
      )}

      {picking && (
        <PickArticleModal
          current={lesson.articleId ?? null}
          onClose={() => setPicking(false)}
          onPick={(id) => {
            const a = articles.find((x) => x.id === id);
            update({ articleId: id, readMinutes: a?.readMinutes ?? lesson.readMinutes });
            setPicking(false);
            toast("ดึงบทความมาแล้ว");
          }}
        />
      )}
    </Page>
  );
}

function PickArticleModal({ current, onClose, onPick }: { current: string | null; onClose: () => void; onPick: (id: string) => void }) {
  const [articles] = useStore("articles");
  const [q, setQ] = useState("");
  const rows = articles.filter((a) => a.status !== "archived" && a.title.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal title="เลือกบทความ" onClose={onClose} wide>
      <div className={s.stack}>
        <input className={s.input} autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อบทความ" />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>บทความ</th><th>สถานะ</th><th className={s.center}>แบบทดสอบ</th><th></th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}<div className={s.tiny}>{a.author} · อ่าน {a.readMinutes} นาที</div></td>
                  <td><Badge tone={a.status === "published" ? "success" : "warning"}>{a.status === "published" ? "เผยแพร่" : "ฉบับร่าง"}</Badge></td>
                  <td className={s.center}>{a.test?.questions.length ? `${a.test.questions.length} ข้อ` : "—"}</td>
                  <td className={s.right}>
                    {a.id === current ? <Badge tone="muted">ใช้อยู่</Badge> : <button className={`${s.primary} ${s.small}`} type="button" onClick={() => onPick(a.id)}>เลือก</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------
// บทเรียนแบบลิงก์ — Zoom คลาสสด, YouTube, Google Drive, แบบประเมิน ฯลฯ
// ---------------------------------------------------------------
function toLocalDT(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function LinkLessonEditor({
  courseId,
  courseTitle,
  lesson,
  idx,
  update,
}: {
  courseId: string;
  courseTitle: string;
  lesson: Lesson;
  idx: number;
  update: (patch: Partial<Lesson>) => void;
}) {
  const kind = lesson.linkKind ?? "other";
  const isLive = Boolean(lesson.liveStartAt);
  return (
    <Page wide>
      <PageHeader
        title={`บทที่ ${idx + 1}: แก้ไขบทเรียน (ลิงก์)`}
        subtitle="ผู้เรียนกดแล้วไปยังเว็บไซต์ภายนอก — บันทึกอัตโนมัติ"
        crumbs={[
          { label: "คอร์สเรียน", href: `${A}/courses` },
          { label: courseTitle, href: `${A}/courses/${courseId}?tab=lessons` },
          { label: `บทที่ ${idx + 1}` },
        ]}
      />
      <div className={s.grid21}>
        <div>
          <Card title="ลิงก์">
            <div className={s.stack}>
              <Field label="URL">
                <input value={lesson.url ?? ""} onChange={(e) => update({ url: e.target.value, linkKind: detectLinkKind(e.target.value) })} placeholder="https://..." />
              </Field>
              <Field label="ประเภท">
                <select value={kind} onChange={(e) => update({ linkKind: e.target.value as Lesson["linkKind"] })}>
                  {Object.entries(LINK_KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <div className={s.grid2}>
                <Field label="เริ่มคลาสสด" hint="(เว้นว่างถ้าไม่ใช่นัดหมาย)">
                  <input type="datetime-local" value={toLocalDT(lesson.liveStartAt)} onChange={(e) => update({ liveStartAt: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                </Field>
                <Field label="สิ้นสุด">
                  <input type="datetime-local" value={toLocalDT(lesson.liveEndAt)} disabled={!isLive} onChange={(e) => update({ liveEndAt: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                </Field>
              </div>
              <Field label="นับว่าจบบทนี้เมื่อ">
                <select value={lesson.linkCompletion ?? "click"} onChange={(e) => update({ linkCompletion: e.target.value as "click" | "manual" })}>
                  <option value="click">ผู้เรียนกดเปิดลิงก์</option>
                  <option value="manual">เจ้าหน้าที่ยืนยันการเข้าร่วม (เช่น เช็คชื่อคลาสสด)</option>
                </select>
              </Field>
            </div>
          </Card>

          <Card title="ตัวอย่างที่ผู้เรียนเห็น">
            <div className={s.questionCard}>
              <div className={s.row}>
                <Badge tone="info">🔗 {LINK_KIND_LABEL[kind]}</Badge>
                {isLive && <Badge tone="warning">คลาสสด {dateTh(lesson.liveStartAt, true)}{lesson.liveEndAt ? ` – ${new Date(lesson.liveEndAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}` : ""}</Badge>}
              </div>
              <div className={s.strong} style={{ margin: "8px 0 4px" }}>{lesson.title}</div>
              {lesson.description && <p className={s.muted} style={{ marginTop: 0 }}>{lesson.description}</p>}
              <a className={s.primary} href={lesson.url || "#"} target="_blank" rel="noreferrer" onClick={(e) => { if (!lesson.url) e.preventDefault(); }}>
                {kind === "zoom" ? "เข้าร่วมคลาสสด" : "เปิดลิงก์"}
              </a>
              <p className={s.tiny} style={{ marginBottom: 0 }}>
                {lesson.linkCompletion === "manual" ? "บทนี้จะนับว่าจบเมื่อเจ้าหน้าที่ยืนยันการเข้าร่วม" : "บทนี้จะนับว่าจบเมื่อผู้เรียนกดเปิดลิงก์"}
              </p>
            </div>
          </Card>

          <QuizEditor
            title="คำถามท้ายบท (ถ้ามี)"
            sub="เช่น แบบทดสอบหลังเข้าร่วมคลาสสด"
            quiz={lesson.quiz}
            onChange={(quiz) => update({ quiz })}
            showTimeLimit={false}
            emptyAction="เพิ่มคำถามท้ายบท"
          />
        </div>
        <div>
          <Card title="ข้อมูลบทเรียน">
            <div className={s.stack}>
              <Field label="ประเภท"><div><Badge tone="info">🔗 ลิงก์</Badge></div></Field>
              <Field label="ชื่อบทเรียน"><input value={lesson.title} onChange={(e) => update({ title: e.target.value })} /></Field>
              <Field label="คำอธิบาย"><textarea value={lesson.description} onChange={(e) => update({ description: e.target.value })} /></Field>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
