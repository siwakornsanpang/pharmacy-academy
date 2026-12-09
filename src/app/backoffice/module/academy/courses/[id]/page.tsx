"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Archive, Copy, FileText, HelpCircle, ListChecks, Pencil, Plus, Send, Trash2, Undo2, Video as VideoIcon } from "lucide-react";
import type { Course, Lesson, LessonType } from "@/lib/mock/types";
import { Badge, Card, Cover, Field, Modal, Page, PageHeader, Segment, StatCard, Stats, Tabs, s } from "@/components/ui";
import { QuizEditor } from "@/components/quiz";
import { LearnersPanel } from "@/components/learners-panel";
import { codesText } from "@/components/activity-codes";
import { NewBatchModal } from "@/components/new-batch";
import { AnnouncementsPanel } from "@/components/announcements";
import { ProgressPanel } from "@/components/progress-panel";
import { useStore, newId } from "@/lib/store";
import { baht, dateTh, duration, num, STATUS_LABEL, STATUS_TONE } from "@/lib/format";
import { confirmDialog, infoList, toast } from "@/lib/alert";
import { LINK_KIND_LABEL, coursePublishBlockers, coursePublishChecks, detectLinkKind, isSequential, nextYearCodeMissing, videoRules } from "@/lib/rules";
import { CheckCircle2, XCircle } from "lucide-react";

const A = "/backoffice/module/academy";
type Tab = "overview" | "lessons" | "exam" | "learners" | "progress" | "announcements";

export default function CourseDetailPage() {
  return (
    <Suspense>
      <CourseDetail />
    </Suspense>
  );
}

function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const [courses, setCourses] = useStore("courses");
  const [categories] = useStore("categories");
  const [videos] = useStore("videos");
  const [enrollments] = useStore("enrollments");
  const [pharmacists] = useStore("pharmacists");
  const [cpeSettings] = useStore("cpeSettings");
  const [announcements] = useStore("announcements");
  const [certTemplates] = useStore("certificateTemplates");
  const [tab, setTab] = useState<Tab>((search.get("tab") as Tab) || "overview");
  const [addLesson, setAddLesson] = useState(false);
  const [newBatch, setNewBatch] = useState(false);

  const c = courses.find((x) => x.id === id);
  if (!c) return <Page><PageHeader title="ไม่พบคอร์ส" crumbs={[{ label: "คอร์สเรียน", href: `${A}/courses` }]} /></Page>;

  const write = (patch: Partial<Course>) => setCourses((list) => list.map((x) => (x.id === c.id ? { ...x, ...patch, updatedAt: new Date().toISOString() } : x)));
  // คอร์สที่เผยแพร่อยู่ ห้ามแก้จนผิดเงื่อนไขเผยแพร่ (เช่น ลบข้อสอบของคอร์ส CPE)
  const update = (patch: Partial<Course>) => {
    if (c.status === "published") {
      const blockers = coursePublishBlockers({ ...c, ...patch }, videos, cpeSettings);
      if (blockers.length) {
        infoList("คอร์สนี้เผยแพร่อยู่ แก้แบบนี้ไม่ได้", blockers, "ถ้าต้องการแก้ ให้ยกเลิกเผยแพร่ก่อน");
        return false;
      }
    }
    write(patch);
    return true;
  };
  const checks = coursePublishChecks(c, videos, cpeSettings);
  const certTemplate = certTemplates.find((t) => t.id === c.certificateTemplateId) ?? certTemplates.find((t) => t.isDefault);
  const batches = courses.filter((x) => (x.seriesId ?? x.id) === (c.seriesId ?? c.id)).sort((x, y) => (x.batch ?? 1) - (y.batch ?? 1));
  const cat = categories.find((x) => x.id === c.categoryId);
  const learners = enrollments.filter((e) => e.kind === "course" && e.refId === c.id);
  const totalVideo = c.lessons.reduce((a, l) => a + (videos.find((v) => v.id === l.videoId)?.durationSec ?? 0), 0);
  const inVideoQ = c.lessons.reduce((a, l) => a + l.videoQuestions.length, 0);

  const setStatus = async (status: Course["status"]) => {
    if (status === "published") {
      const blockers = coursePublishBlockers(c, videos, cpeSettings);
      if (blockers.length) return infoList("ยังเผยแพร่ไม่ได้", blockers, "แก้ให้ครบแล้วกดเผยแพร่อีกครั้ง");
    }
    const label = { published: "เผยแพร่คอร์สนี้?", draft: "ยกเลิกการเผยแพร่ (กลับเป็นฉบับร่าง)?", archived: "ย้ายคอร์สไปเก็บถาวร?" }[status];
    if (!(await confirmDialog(label, status === "archived" ? "ผู้เรียนเดิมยังเข้าถึงได้ แต่จะไม่เปิดรับผู้เรียนใหม่" : undefined))) return;
    write({ status, publishedAt: status === "published" ? new Date().toISOString() : c.publishedAt });
    toast("อัปเดตสถานะแล้ว");
  };

  const remove = async () => {
    if (c.enrollments > 0 || learners.length > 0) {
      if (await confirmDialog("คอร์สนี้ลบถาวรไม่ได้", `มีผู้เรียน ${num(c.enrollments)} คน / คำสั่งซื้อ / ใบรับรองผูกอยู่ ต้องการย้ายไปเก็บถาวรแทนหรือไม่?`, true)) {
        write({ status: "archived" });
        toast("ย้ายไปเก็บถาวรแล้ว");
      }
      return;
    }
    if (!(await confirmDialog(`ลบคอร์ส "${c.title}"?`, "การลบไม่สามารถย้อนกลับได้", true))) return;
    setCourses((list) => list.filter((x) => x.id !== c.id));
    toast("ลบคอร์สแล้ว");
    router.push(`${A}/courses`);
  };

  const moveLesson = (idx: number, dir: -1 | 1) => {
    const ls = [...c.lessons];
    const j = idx + dir;
    if (j < 0 || j >= ls.length) return;
    [ls[idx], ls[j]] = [ls[j], ls[idx]];
    update({ lessons: ls });
  };
  const deleteLesson = async (l: Lesson) => {
    if (!(await confirmDialog(`ลบบทเรียน "${l.title}"?`, "คำถามระหว่างวิดีโอและคำถามท้ายบทจะถูกลบด้วย", true))) return;
    if (update({ lessons: c.lessons.filter((x) => x.id !== l.id) })) toast("ลบบทเรียนแล้ว");
  };

  return (
    <Page wide>
      <PageHeader
        title={c.title}
        crumbs={[{ label: "คอร์สเรียน", href: `${A}/courses` }, { label: c.title }]}
        actions={
          <>
            {c.status !== "published" && c.status !== "archived" && <button className={s.primary} type="button" onClick={() => setStatus("published")}><Send size={16} /> เผยแพร่</button>}
            {c.status === "published" && <button className={s.ghost} type="button" onClick={() => setStatus("draft")}><Undo2 size={16} /> ยกเลิกเผยแพร่</button>}
            {c.status === "archived" && <button className={s.ghost} type="button" onClick={() => setStatus("draft")}><Undo2 size={16} /> นำกลับมาเป็นฉบับร่าง</button>}
            {c.status !== "archived" && <button className={s.ghost} type="button" onClick={() => setStatus("archived")}><Archive size={16} /> เก็บถาวร</button>}
            <button className={s.outline} type="button" onClick={() => setNewBatch(true)}><Copy size={16} /> เปิดรุ่นใหม่</button>
            <Link className={s.outline} href={`${A}/courses/${c.id}/edit`}><Pencil size={16} /> แก้ไขข้อมูล</Link>
            <button className={s.danger} type="button" onClick={remove}><Trash2 size={16} /> ลบ</button>
          </>
        }
      />

      <Card>
        <div className={s.row} style={{ alignItems: "flex-start", flexWrap: "nowrap", gap: "1.25rem" }}>
          <div style={{ width: 300, flex: "0 0 auto" }}><Cover color={c.cover} label={c.title} size="lg" /></div>
          <div style={{ flex: 1 }}>
            <div className={s.row} style={{ marginBottom: 8 }}>
              <Badge tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
              {c.batch && <Badge tone="info">รุ่นที่ {c.batch}</Badge>}
              <Badge tone="brand">{cat?.name}</Badge>
              {c.creditType !== "none" && <Badge tone="info">{c.credits} {c.creditType}</Badge>}
              {c.tags.map((t) => <span key={t} className={s.chip}>#{t}</span>)}
            </div>
            <p className={s.muted} style={{ marginTop: 0 }}>{c.summary}</p>
            <dl className={s.kv} style={{ gridTemplateColumns: "120px 1fr 120px 1fr" }}>
              <dt>ผู้สอน</dt><dd>{c.instructor || "—"}</dd>
              <dt>ราคา</dt><dd>{c.price > 0 ? baht(c.price) : "ฟรี"}</dd>
              <dt>รหัสกิจกรรม</dt><dd className={s.mono}>{c.activityCodes.length ? codesText(c.activityCodes) : "—"}</dd>
              <dt>จำนวนรับ</dt><dd>{c.maxStudents ?? "ไม่จำกัด"}</dd>
              <dt>ปิดรับสมัคร</dt><dd>{dateTh(c.enrollDeadline)}</dd>
              <dt>สิ้นสุดคอร์ส</dt><dd>{dateTh(c.endAt)}</dd>
              <dt>เผยแพร่เมื่อ</dt><dd>{dateTh(c.publishedAt)}</dd>
              <dt>อัปเดตล่าสุด</dt><dd>{dateTh(c.updatedAt, true)}</dd>
              <dt>ใบประกาศ</dt><dd>{c.hasCertificate ? <Link className={s.link} href={`${A}/certificates/${certTemplate?.id}`}>{certTemplate?.name ?? "-"}</Link> : "ไม่ออก"}</dd>
            </dl>
          </div>
        </div>
      </Card>

      <Stats>
        <StatCard icon={<VideoIcon size={22} />} label="บทเรียน" value={c.lessons.length} hint={`วิดีโอรวม ${duration(totalVideo)}`} />
        <StatCard icon={<HelpCircle size={22} />} label="คำถามระหว่างวิดีโอ" value={inVideoQ} />
        <StatCard icon={<ListChecks size={22} />} label="ข้อสอบท้ายคอร์ส" value={c.exam ? `${c.exam.questions.length} ข้อ` : "—"} hint={c.exam ? `ผ่าน ${c.exam.passPercent}%` : "ยังไม่ได้ตั้ง"} />
        <StatCard icon={<FileText size={22} />} label="ผู้เรียน / จบแล้ว" value={`${num(c.enrollments)} / ${num(c.completions)}`} hint={`คะแนนรีวิว ${c.rating || "—"}`} />
      </Stats>

      {nextYearCodeMissing(c) && (
        <div className={s.notice} style={{ marginBottom: "1.1rem" }}>
          ยังไม่มีรหัสกิจกรรมของปี {nextYearCodeMissing(c)! + 543} — เภสัชกรที่เรียนจบตั้งแต่ 1 ม.ค. {nextYearCodeMissing(c)! + 543} จะส่งรายงานหน่วยกิตไม่ได้ ให้ยื่นขอรหัสกับ ศศภ. แล้วเพิ่มที่{" "}
          <Link className={s.link} href={`${A}/courses/${c.id}/edit`}>แก้ไขข้อมูลคอร์ส</Link>
        </div>
      )}

      {c.status !== "published" && (
        <Card
          title="ความพร้อมก่อนเผยแพร่"
          sub={checks.every((x) => x.ok) ? "ครบทุกเงื่อนไข — กด “เผยแพร่” ได้เลย" : "ต้องผ่านทุกข้อจึงจะเผยแพร่ได้"}
        >
          <div className={s.row} style={{ gap: "1.25rem" }}>
            {checks.map((x) => (
              <span key={x.label} className={s.row} style={{ gap: 6, color: x.ok ? "#2f7d5b" : "#b91c1c" }}>
                {x.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />} {x.label}
              </span>
            ))}
          </div>
        </Card>
      )}

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "overview", label: "ภาพรวม" },
          { id: "lessons", label: `บทเรียน (${c.lessons.length})` },
          { id: "exam", label: "แบบทดสอบท้ายคอร์ส" },
          { id: "learners", label: `ผู้เรียน (${learners.length})` },
          { id: "progress", label: "ความคืบหน้า" },
          { id: "announcements", label: `ประกาศ (${announcements.filter((a) => a.courseId === c.id).length})` },
        ]}
      />

      {tab === "overview" && batches.length > 1 && (
        <Card title="รุ่นทั้งหมดของคอร์สนี้">
          {batches.map((b) => (
            <div key={b.id} className={s.listItem}>
              <Badge tone="info">รุ่นที่ {b.batch ?? 1}</Badge>
              <div style={{ flex: 1 }}>
                {b.id === c.id ? <span className={s.strong}>{b.title} (รุ่นนี้)</span> : <Link className={s.link} href={`${A}/courses/${b.id}`}>{b.title}</Link>}
              </div>
              <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
              <span className={s.tiny}>{num(b.enrollments)} ผู้เรียน</span>
            </div>
          ))}
        </Card>
      )}

      {tab === "overview" && (
        <Card title="รายละเอียดคอร์ส" actions={<Link className={s.link} href={`${A}/courses/${c.id}/edit`}>แก้ไข</Link>}>
          <p style={{ whiteSpace: "pre-line", margin: 0 }}>{c.details || "—"}</p>
          <div className={s.notice} style={{ marginTop: "1rem" }}>
            เงื่อนไขจบคอร์ส: ดูวิดีโอ / อ่านบทความครบทุกบท + ตอบคำถามระหว่างวิดีโอ + ผ่านคำถามท้ายบท (ถ้ามี) + สอบผ่านแบบทดสอบท้ายคอร์ส ≥ {c.exam?.passPercent ?? "—"}%
            {c.hasCertificate && " → ออกใบรับรอง"} {c.creditType !== "none" && `และได้รับ ${c.credits} ${c.creditType}`}
          </div>
        </Card>
      )}

      {tab === "lessons" && (
        <>
          <div className={s.between} style={{ marginBottom: "0.8rem" }}>
            <label className={s.check} title="ต้องจบบทก่อนหน้าจึงเปิดบทถัดไป และต้องจบทุกบทจึงทำข้อสอบท้ายคอร์สได้">
              <input type="checkbox" checked={isSequential(c)} onChange={(e) => update({ sequential: e.target.checked })} />
              <span>
                <b>เรียนตามลำดับ</b> <span className={s.muted}>— ต้องจบบทก่อนหน้าจึงเปิดบทถัดไป และจบทุกบทจึงทำข้อสอบท้ายคอร์สได้</span>
              </span>
            </label>
            <button className={s.primary} type="button" onClick={() => setAddLesson(true)}><Plus size={16} /> เพิ่มบทเรียน</button>
          </div>
          {c.lessons.length === 0 && <div className={`${s.empty} ${s.center}`} style={{ padding: "2rem" }}>ยังไม่มีบทเรียน — กด “เพิ่มบทเรียน” เพื่อเริ่ม</div>}
          {c.lessons.map((l, i) => {
            const v = videos.find((x) => x.id === l.videoId);
            return (
              <div key={l.id} className={s.lessonCard}>
                <div className={s.lessonCardHead}>
                  <span className={s.lessonIdx}>{i + 1}</span>
                  <div style={{ flex: 1 }}>
                    <Link className={s.link} href={`${A}/courses/${c.id}/lessons/${l.id}`}>{l.title}</Link>
                    <div className={s.row} style={{ marginTop: 4 }}>
                      {l.type === "link" ? (
                        <>
                          <Badge tone="info">ลิงก์</Badge>
                          <span className={s.tiny}>🔗 {LINK_KIND_LABEL[l.linkKind ?? "other"]}{l.liveStartAt ? ` · ${dateTh(l.liveStartAt, true)}` : ""}</span>
                        </>
                      ) : l.type === "article" ? (
                        <>
                          <Badge tone="info">บทความ</Badge>
                          <span className={s.tiny}>📄 {l.articleId ? "ดึงจากบทความ · " : "เขียนในบทเรียน · "}อ่านประมาณ {l.readMinutes ?? 5} นาที</span>
                        </>
                      ) : (
                        <>
                          <Badge tone="brand">วิดีโอ</Badge>
                          <span className={s.tiny}>🎬 {v ? `${v.name} · ${duration(v.durationSec)}` : "ยังไม่ได้เลือกวิดีโอ"}</span>
                          <Badge tone={l.videoQuestions.length ? "info" : "muted"}>คำถามระหว่างวิดีโอ {l.videoQuestions.length}</Badge>
                        </>
                      )}
                      <Badge tone={l.quiz ? "brand" : "muted"}>{l.quiz ? `คำถามท้ายบท ${l.quiz.questions.length} ข้อ` : "ไม่มีคำถามท้ายบท"}</Badge>
                      <Badge tone="muted">เอกสาร {l.documents.length}</Badge>
                      {(l.type ?? "video") === "video" && (
                        <Badge tone="muted">
                          จบเมื่อดู {videoRules(l).minWatchPercent}%{videoRules(l).preventSkip ? " · ห้ามกรอ" : ""}
                        </Badge>
                      )}
                      {isSequential(c) && i > 0 && <Badge tone="warning">🔒 เปิดเมื่อจบบทที่ {i}</Badge>}
                    </div>
                  </div>
                  <div className={s.actions}>
                    <button className={s.iconBtn} type="button" onClick={() => moveLesson(i, -1)} disabled={i === 0} title="เลื่อนขึ้น"><ArrowUp size={16} /></button>
                    <button className={s.iconBtn} type="button" onClick={() => moveLesson(i, 1)} disabled={i === c.lessons.length - 1} title="เลื่อนลง"><ArrowDown size={16} /></button>
                    <Link className={`${s.ghost} ${s.small}`} href={`${A}/courses/${c.id}/lessons/${l.id}`}>แก้ไขบทเรียน</Link>
                    <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => deleteLesson(l)} title="ลบ"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}

      {tab === "exam" && isSequential(c) && (
        <div className={s.notice} style={{ marginBottom: "1rem" }}>🔒 ผู้เรียนทำแบบทดสอบท้ายคอร์สได้เมื่อเรียนจบทุกบทแล้ว (ตั้งค่าที่แท็บบทเรียน → เรียนตามลำดับ)</div>
      )}
      {tab === "exam" && (
        <QuizEditor
          title="แบบทดสอบท้ายคอร์ส (Final Exam)"
          sub="วัดผลผู้เรียนหลังจบคอร์ส — ต้องผ่านจึงจะได้รับใบรับรองและหน่วยกิต"
          quiz={c.exam}
          onChange={(exam) => update({ exam })}
          emptyAction="สร้างแบบทดสอบท้ายคอร์ส"
        />
      )}

      {tab === "learners" && <LearnersPanel course={c} />}
      {tab === "progress" && <ProgressPanel course={c} />}
      {tab === "announcements" && <AnnouncementsPanel course={c} />}

      {newBatch && <NewBatchModal course={c} onClose={() => setNewBatch(false)} />}

      {addLesson && (
        <AddLessonModal
          onClose={() => setAddLesson(false)}
          onSave={(l) => {
            if (!update({ lessons: [...c.lessons, l] })) return;
            setAddLesson(false);
            toast("เพิ่มบทเรียนแล้ว");
            router.push(`${A}/courses/${c.id}/lessons/${l.id}`);
          }}
        />
      )}
    </Page>
  );
}

function AddLessonModal({ onClose, onSave }: { onClose: () => void; onSave: (l: Lesson) => void }) {
  const [videos] = useStore("videos");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoId, setVideoId] = useState("");
  const [type, setType] = useState<LessonType>("video");
  const [articles] = useStore("articles");
  const [articleSource, setArticleSource] = useState<"existing" | "new">("existing");
  const [articleId, setArticleId] = useState("");
  const [url, setUrl] = useState("");
  const [liveStartAt, setLiveStartAt] = useState("");
  const picked = articles.find((a) => a.id === articleId);
  const save = () => {
    if (type === "article" && articleSource === "existing" && !picked) return toast("กรุณาเลือกบทความ", "warning");
    const finalTitle = title.trim() || (type === "article" && picked ? picked.title : "");
    if (!finalTitle) return toast("กรุณากรอกชื่อบทเรียน", "warning");
    if (type === "link") {
      if (!url.trim()) return toast("กรุณาใส่ลิงก์", "warning");
      return onSave({
        id: newId("lesson"),
        type,
        title: finalTitle,
        description,
        videoId: null,
        url: url.trim(),
        linkKind: detectLinkKind(url),
        liveStartAt: liveStartAt ? new Date(liveStartAt).toISOString() : null,
        liveEndAt: null,
        linkCompletion: liveStartAt ? "manual" : "click",
        documents: [],
        videoQuestions: [],
        quiz: null,
      });
    }
    onSave(
      type === "article"
        ? {
            id: newId("lesson"),
            type,
            title: finalTitle,
            description: description || (picked?.excerpt ?? ""),
            videoId: null,
            articleId: articleSource === "existing" ? articleId : null,
            content: "",
            readMinutes: picked?.readMinutes ?? 5,
            documents: [],
            videoQuestions: [],
            quiz: null,
          }
        : { id: newId("lesson"), type, title, description, videoId: videoId || null, documents: [], videoQuestions: [], quiz: null },
    );
  };
  return (
    <Modal
      title="เพิ่มบทเรียน"
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={save}>{type === "article" ? (articleSource === "existing" ? "เพิ่มบทเรียน" : "เพิ่มและไปเขียนเนื้อหา") : type === "link" ? "เพิ่มบทเรียน" : "เพิ่มและไปตั้งค่าคำถาม"}</button>
        </>
      }
    >
      <div className={s.stack}>
        <Field label="ประเภทบทเรียน">
          <Segment<LessonType>
            value={type}
            onChange={setType}
            options={[
              { id: "video", label: "🎬 วิดีโอ" },
              { id: "article", label: "📄 บทความ" },
              { id: "link", label: "🔗 ลิงก์" },
            ]}
          />
        </Field>
        <p className={s.tiny} style={{ margin: 0 }}>
          {type === "video"
            ? "ดูวิดีโอ + คำถามระหว่างดู + คำถามท้ายบท"
            : type === "article"
              ? "อ่านเนื้อหาบนหน้าเว็บ + คำถามท้ายบท (ไม่มีวิดีโอ)"
              : "กดแล้วไปเว็บอื่น เช่น Zoom คลาสสด, YouTube, Google Drive, แบบประเมิน"}
        </p>
        {type === "article" && (
          <>
            <Field label="เนื้อหาบทความ">
              <Segment<"existing" | "new">
                value={articleSource}
                onChange={setArticleSource}
                options={[
                  { id: "existing", label: "ดึงจากบทความที่มีอยู่" },
                  { id: "new", label: "เขียนใหม่ในบทเรียนนี้" },
                ]}
              />
            </Field>
            {articleSource === "existing" && (
              <Field label="เลือกบทความ *" hint="(จากเมนูบทความ — แก้ที่บทความต้นฉบับแล้วบทเรียนนี้เปลี่ยนตาม)">
                <select value={articleId} onChange={(e) => setArticleId(e.target.value)}>
                  <option value="">— เลือกบทความ —</option>
                  {articles.filter((a) => a.status !== "archived").map((a) => (
                    <option key={a.id} value={a.id}>{a.title}{a.status === "draft" ? " (ฉบับร่าง)" : ""}</option>
                  ))}
                </select>
              </Field>
            )}
          </>
        )}
        <Field label={type === "article" && articleSource === "existing" ? "ชื่อบทเรียน" : "ชื่อบทเรียน *"} hint={type === "article" && articleSource === "existing" ? "(เว้นว่าง = ใช้ชื่อบทความ)" : undefined}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={picked?.title ?? ""} />
        </Field>
        <Field label="คำอธิบาย"><textarea value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        {type === "link" && (
          <>
            <Field label="ลิงก์ (URL) *">
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://zoom.us/j/... หรือ https://youtube.com/..." />
            </Field>
            {url && <p className={s.tiny} style={{ margin: 0 }}>ประเภทที่ตรวจพบ: {LINK_KIND_LABEL[detectLinkKind(url)]}</p>}
            <Field label="วันเวลาคลาสสด" hint="(ถ้าเป็นนัดหมาย เช่น Zoom — เว้นว่างได้)">
              <input type="datetime-local" value={liveStartAt} onChange={(e) => setLiveStartAt(e.target.value)} />
            </Field>
          </>
        )}
        {type === "video" && (
          <Field label="วิดีโอจากคลัง" hint="(อัปโหลดใหม่ได้ที่เมนูคลังวิดีโอ)">
            <select value={videoId} onChange={(e) => setVideoId(e.target.value)}>
              <option value="">— เลือกภายหลัง —</option>
              {videos.filter((v) => v.status === "READY").map((v) => <option key={v.id} value={v.id}>{v.name} ({duration(v.durationSec)})</option>)}
            </select>
          </Field>
        )}
      </div>
    </Modal>
  );
}
