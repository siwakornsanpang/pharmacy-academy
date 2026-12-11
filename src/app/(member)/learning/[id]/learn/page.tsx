"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, ExternalLink, FileText, Lock, Megaphone, RotateCcw, Timer } from "lucide-react";
import s from "@/web/academy.module.css";
import { LESSON_TYPE_LABEL, LessonTypeIcon } from "@/web/academy-ui";
import { VideoPlayer } from "@/web/video-player";
import { QuestionForm, useShuffled } from "@/web/quiz-runner";
import {
  activeEnrollment,
  allLessonsDone,
  blankProgress,
  examUnlocked,
  finalPercent,
  lessonStatuses,
  progressId,
  saveProgress,
  scoreQuiz,
  submitExam,
} from "@/web/learner";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { dateTh } from "@/lib/format";
import { LINK_KIND_LABEL } from "@/lib/rules";
import type { Course, Enrollment, ExamAttempt, Lesson, LessonProgress } from "@/lib/mock/types";

type View = { kind: "lesson"; index: number } | { kind: "exam" };

export default function LearnPage() {
  const { id } = useParams<{ id: string }>();
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [enrollments] = useStore("enrollments");
  const [allProgress] = useStore("lessonProgress");
  const [announcements] = useStore("announcements");
  const c = courses.find((x) => x.id === id);
  const enrollment = c ? activeEnrollment(enrollments, member?.id, c.id) : null;
  const progress = useMemo(() => allProgress.filter((p) => p.enrollmentId === enrollment?.id), [allProgress, enrollment?.id]);
  const statuses = c ? lessonStatuses(c, progress) : [];
  const [view, setView] = useState<View | null>(null);

  // เปิดบทแรกที่ยังไม่จบ (หรือข้อสอบถ้าเรียนครบแล้ว)
  useEffect(() => {
    if (view || !c || !enrollment) return;
    const i = statuses.findIndex((x) => x === "current");
    setView(i >= 0 ? { kind: "lesson", index: i } : c.exam && !enrollment.completed ? { kind: "exam" } : { kind: "lesson", index: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.id, enrollment?.id]);

  if (!c || !member) return null;
  if (!enrollment) {
    return (
      <div className={s.container} style={{ padding: "4rem 1.5rem" }}>
        <h1 className={s.h1}>ยังไม่มีสิทธิ์เรียนคอร์สนี้</h1>
        <p className={s.muted}>ลงทะเบียนหรือซื้อคอร์สก่อนเข้าบทเรียน</p>
        <Link href={`/learning/${c.id}`} className={`${s.btn} ${s.btnPrimary}`}>ไปหน้าคอร์ส</Link>
      </div>
    );
  }

  const notice = announcements.filter((a) => a.courseId === c.id && a.pinned)[0];
  const lessonsDone = statuses.filter((x) => x === "done").length;
  const canExam = c.exam && examUnlocked(c, progress);

  return (
    <div className={s.learnWrap}>
      <aside className={s.side}>
        <Link href={`/learning/${c.id}`} className={s.tiny} style={{ textDecoration: "none", display: "inline-flex", gap: 4, alignItems: "center" }}>
          <ArrowLeft size={14} /> หน้าคอร์ส
        </Link>
        <div style={{ fontWeight: 700, lineHeight: 1.4 }}>{c.title}</div>
        <div>
          <div className={s.between}><span className={s.tiny}>ความคืบหน้า</span><b>{enrollment.progress}%</b></div>
          <div className={s.progress} style={{ marginTop: 4 }}><div style={{ width: `${enrollment.progress}%` }} /></div>
          <div className={s.tiny} style={{ marginTop: 4 }}>จบแล้ว {lessonsDone}/{c.lessons.length} บท{c.exam ? ` · ข้อสอบ${enrollment.completed ? "ผ่านแล้ว" : "ยังไม่ผ่าน"}` : ""}</div>
        </div>
        {enrollment.completed && enrollment.certificateCode && (
          <Link href={`/learning/${c.id}/certificate`} className={`${s.btn} ${s.btnPrimary}`}><Award size={18} /> ดูใบประกาศ</Link>
        )}
        <div style={{ display: "grid", gap: 4 }}>
          {c.lessons.map((l, i) => {
            const st = statuses[i];
            const on = view?.kind === "lesson" && view.index === i;
            return (
              <button key={l.id} type="button" className={`${s.lessonBtn} ${on ? s.lessonOn : ""}`} disabled={st === "locked"} onClick={() => setView({ kind: "lesson", index: i })}>
                <span className={`${s.lessonNum} ${st === "done" ? s.numDone : on || st === "current" ? s.numCurrent : ""}`}>
                  {st === "done" ? <CheckCircle2 size={16} /> : st === "locked" ? <Lock size={13} /> : i + 1}
                </span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontWeight: 500, lineHeight: 1.35 }}>{l.title.replace(/^บทที่ \d+:\s*/, "")}</span>
                  <span className={s.tiny} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                    <LessonTypeIcon type={l.type} size={13} /> {LESSON_TYPE_LABEL[l.type ?? "video"]}
                    {st === "locked" ? ` · เปิดเมื่อจบบทที่ ${i}` : ""}
                  </span>
                </span>
              </button>
            );
          })}
          {c.exam && (
            <button type="button" className={`${s.lessonBtn} ${view?.kind === "exam" ? s.lessonOn : ""}`} disabled={!canExam} onClick={() => setView({ kind: "exam" })}>
              <span className={`${s.lessonNum} ${enrollment.completed ? s.numDone : view?.kind === "exam" ? s.numCurrent : ""}`}>
                {enrollment.completed ? <CheckCircle2 size={16} /> : canExam ? <Award size={14} /> : <Lock size={13} />}
              </span>
              <span style={{ flex: 1 }}>
                <span style={{ display: "block", fontWeight: 500 }}>แบบทดสอบท้ายคอร์ส</span>
                <span className={s.tiny}>{canExam ? `ผ่าน ${c.exam.passPercent}%` : "เปิดเมื่อเรียนจบทุกบท"}</span>
              </span>
            </button>
          )}
        </div>
      </aside>

      <section className={s.stage}>
        {notice && (
          <div className={`${s.card} ${s.cardSand}`} style={{ padding: "0.9rem 1.2rem" }}>
            <b><Megaphone size={16} style={{ verticalAlign: "-3px" }} /> {notice.title}</b> <span className={s.muted}>— {notice.body}</span>
          </div>
        )}
        {view?.kind === "lesson" && c.lessons[view.index] && (
          <LessonView
            key={c.lessons[view.index].id}
            course={c}
            enrollment={enrollment}
            lesson={c.lessons[view.index]}
            index={view.index}
            progress={progress.find((p) => p.id === progressId(enrollment.id, c.lessons[view.index].id)) ?? blankProgress(enrollment.id, c.lessons[view.index].id)}
            onNext={() => {
              if (view.index + 1 < c.lessons.length) setView({ kind: "lesson", index: view.index + 1 });
              else if (c.exam) setView({ kind: "exam" });
            }}
            hasNext={view.index + 1 < c.lessons.length || Boolean(c.exam)}
          />
        )}
        {view?.kind === "exam" && c.exam && <ExamView course={c} enrollment={enrollment} progress={progress} />}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------
function LessonView({
  course,
  enrollment,
  lesson,
  index,
  progress,
  onNext,
  hasNext,
}: {
  course: Course;
  enrollment: Enrollment;
  lesson: Lesson;
  index: number;
  progress: LessonProgress;
  onNext: () => void;
  hasNext: boolean;
}) {
  const [videos] = useStore("videos");
  const [articles] = useStore("articles");
  const save = (patch: Partial<LessonProgress>) => saveProgress(course, enrollment, lesson.id, patch);
  const type = lesson.type ?? "video";
  const video = videos.find((v) => v.id === lesson.videoId);
  const linked = articles.find((a) => a.id === lesson.articleId);

  return (
    <>
      <div>
        <div className={s.tiny}>บทที่ {index + 1} · {LESSON_TYPE_LABEL[type]}</div>
        <h1 className={s.h1} style={{ fontSize: "1.6rem" }}>{lesson.title.replace(/^บทที่ \d+:\s*/, "")}</h1>
        {lesson.description && <p className={s.muted} style={{ margin: 0 }}>{lesson.description}</p>}
      </div>

      {type === "video" &&
        (video ? (
          <VideoPlayer lesson={lesson} video={video} progress={progress} onSave={save} />
        ) : (
          <div className={s.notice}>บทนี้ยังไม่มีวิดีโอ</div>
        ))}

      {type === "article" && (
        <div className={s.card}>
          <div className={s.row} style={{ marginBottom: 12 }}>
            <span className={`${s.badge} ${s.badgeOlive}`}><FileText size={14} /> อ่านประมาณ {lesson.readMinutes ?? 5} นาที</span>
          </div>
          <div className={s.article} dangerouslySetInnerHTML={{ __html: linked ? linked.content : lesson.content ?? "" }} />
          <div style={{ marginTop: "1.2rem" }}>
            {progress.contentDone ? (
              <span className={`${s.badge} ${s.badgeGreen}`}><CheckCircle2 size={14} /> อ่านจบแล้ว</span>
            ) : (
              <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={() => save({ contentDone: true })}>อ่านจบแล้ว</button>
            )}
          </div>
        </div>
      )}

      {type === "link" && (
        <div className={s.card}>
          <div className={s.row} style={{ marginBottom: 10 }}>
            <span className={`${s.badge} ${s.badgeBlue}`}>🔗 {LINK_KIND_LABEL[lesson.linkKind ?? "other"]}</span>
            {lesson.liveStartAt && <span className={`${s.badge} ${s.badgeAmber}`}><Clock size={13} /> {dateTh(lesson.liveStartAt, true)}</span>}
          </div>
          <p className={s.muted}>{lesson.linkCompletion === "manual" ? "บทนี้นับว่าจบเมื่อเจ้าหน้าที่ยืนยันการเข้าร่วม" : "บทนี้นับว่าจบเมื่อกดเปิดลิงก์"}</p>
          <div className={s.row}>
            <a
              className={`${s.btn} ${s.btnPrimary}`}
              href={lesson.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => lesson.linkCompletion !== "manual" && save({ contentDone: true })}
            >
              <ExternalLink size={16} /> {lesson.linkKind === "zoom" ? "เข้าร่วมคลาสสด" : "เปิดลิงก์"}
            </a>
            {lesson.linkCompletion === "manual" && !progress.contentDone && (
              <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => save({ contentDone: true })}>จำลอง: เจ้าหน้าที่ยืนยันการเข้าร่วมแล้ว</button>
            )}
            {progress.contentDone && <span className={`${s.badge} ${s.badgeGreen}`}><CheckCircle2 size={14} /> เข้าร่วมแล้ว</span>}
          </div>
        </div>
      )}

      {lesson.documents.length > 0 && (
        <div className={s.card}>
          <div className={s.h3}>เอกสารประกอบ</div>
          {lesson.documents.map((d) => (
            <div key={d.id} className={s.row} style={{ padding: "0.4rem 0" }}>
              <FileText size={18} color="#737300" /> {d.name} <span className={s.tiny}>({(d.sizeKb / 1024).toFixed(1)} MB)</span>
            </div>
          ))}
        </div>
      )}

      {lesson.quiz && lesson.quiz.questions.length > 0 && <LessonQuiz lesson={lesson} progress={progress} onSave={save} />}

      {progress.completed && (
        <div className={s.success} style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
          <span><CheckCircle2 size={18} style={{ verticalAlign: "-4px" }} /> จบบทนี้แล้ว</span>
          {hasNext && <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={onNext}>ไปต่อ <ArrowRight size={16} /></button>}
        </div>
      )}
    </>
  );
}

function LessonQuiz({ lesson, progress, onSave }: { lesson: Lesson; progress: LessonProgress; onSave: (p: Partial<LessonProgress>) => void }) {
  const quiz = lesson.quiz!;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ percent: number; passed: boolean } | null>(null);
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const qs = useShuffled(quiz.questions, quiz.shuffleQuestions ?? false, quiz.shuffleOptions ?? false, seed);
  const attemptsLeft = quiz.maxAttempts == null ? null : quiz.maxAttempts - progress.quizAttempts;

  if (!progress.contentDone) {
    return (
      <div className={`${s.card} ${s.cardSand}`}>
        <div className={s.h3}><Lock size={16} style={{ verticalAlign: "-2px" }} /> คำถามท้ายบท ({quiz.questions.length} ข้อ)</div>
        <p className={s.muted} style={{ margin: 0 }}>{(lesson.type ?? "video") === "video" ? "ดูวิดีโอให้ครบก่อน" : "อ่าน/เข้าร่วมให้ครบก่อน"} จึงจะทำคำถามท้ายบทได้</p>
      </div>
    );
  }
  if (progress.quizPassed && !result) {
    return <div className={s.success}><CheckCircle2 size={16} style={{ verticalAlign: "-3px" }} /> ผ่านคำถามท้ายบทแล้ว ({progress.quizBestPercent}%)</div>;
  }

  const submit = () => {
    const { score, max, pendingFree } = scoreQuiz(quiz.questions, answers);
    // คำถามท้ายบท: ข้อเขียนนับเป็นคะแนนเต็มเมื่อตอบ (ไม่ต้องรอตรวจ)
    const free = quiz.questions.filter((q) => q.type === "FREE_TEXT" && (answers[q.id] ?? "").trim()).reduce((n, q) => n + q.score, 0);
    const percent = max ? Math.round(((score + (pendingFree ? free : 0)) / max) * 100) : 100;
    const attempts = progress.quizAttempts + 1;
    const best = finalPercent(quiz, [...(progress.quizBestPercent != null ? [progress.quizBestPercent] : []), percent]) ?? percent;
    const passed = percent >= quiz.passPercent;
    onSave({ quizAttempts: attempts, quizBestPercent: Math.max(best, progress.quizBestPercent ?? 0), quizPassed: progress.quizPassed || passed });
    setResult({ percent, passed });
  };

  return (
    <div className={s.card}>
      <div className={s.between} style={{ marginBottom: "1rem" }}>
        <div className={s.h3} style={{ margin: 0 }}>คำถามท้ายบท</div>
        <span className={s.tiny}>ผ่าน {quiz.passPercent}% · {attemptsLeft == null ? "ทำซ้ำได้ไม่จำกัด" : `เหลือ ${attemptsLeft} ครั้ง`}</span>
      </div>
      <QuestionForm questions={qs} answers={answers} onChange={setAnswers} reveal={Boolean(result)} />
      <div style={{ marginTop: "1.2rem" }}>
        {result ? (
          <div className={s.row}>
            <span className={`${s.badge} ${result.passed ? s.badgeGreen : s.badgeRed}`} style={{ fontSize: "0.95rem" }}>
              {result.passed ? "ผ่าน" : "ไม่ผ่าน"} {result.percent}%
            </span>
            {!result.passed && (attemptsLeft == null || attemptsLeft > 0) && (
              <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => { setResult(null); setAnswers({}); setSeed(seed + 1); }}>
                <RotateCcw size={16} /> ทำอีกครั้ง
              </button>
            )}
            {!result.passed && attemptsLeft === 0 && <span className={s.error}>ใช้สิทธิ์ทำครบแล้ว กรุณาติดต่อเจ้าหน้าที่</span>}
          </div>
        ) : (
          <button
            type="button"
            className={`${s.btn} ${s.btnPrimary}`}
            disabled={attemptsLeft === 0 || quiz.questions.some((q) => !(answers[q.id] ?? "").trim())}
            onClick={submit}
          >
            ส่งคำตอบ
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------
function ExamView({ course, enrollment, progress }: { course: Course; enrollment: Enrollment; progress: LessonProgress[] }) {
  const exam = course.exam!;
  const { member } = useAuth();
  const [attemptsAll] = useStore("examAttempts");
  const attempts = attemptsAll.filter((a) => a.enrollmentId === enrollment.id);
  const [running, setRunning] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [seed, setSeed] = useState(1);
  const [left, setLeft] = useState(0);
  const [last, setLast] = useState<ExamAttempt | null>(null);
  const qs = useShuffled(exam.questions, exam.shuffleQuestions ?? false, exam.shuffleOptions ?? false, seed);
  const used = attempts.length;
  const remaining = exam.maxAttempts == null ? null : exam.maxAttempts - used;
  const pendingGrade = attempts.some((a) => a.status === "pending_grading");
  const graded = attempts.filter((a) => a.status !== "pending_grading").map((a) => a.percent);
  const counted = finalPercent(exam, graded);

  useEffect(() => {
    if (!running || !exam.timeLimitMinutes) return;
    const t = setInterval(() => setLeft((x) => (x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [running, exam.timeLimitMinutes]);

  const start = () => {
    setAnswers({});
    setSeed(Date.now() % 100000);
    setLeft((exam.timeLimitMinutes ?? 0) * 60);
    setLast(null);
    setRunning(true);
  };
  const submit = () => {
    if (!member) return;
    const a = submitExam(member, course, enrollment, answers);
    setLast(a);
    setRunning(false);
  };
  useEffect(() => {
    if (running && exam.timeLimitMinutes && left === 0) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  if (!allLessonsDone(course, progress) && !enrollment.completed && !examUnlocked(course, progress)) {
    return <div className={s.notice}>เรียนให้จบทุกบทก่อน จึงจะทำแบบทดสอบท้ายคอร์สได้</div>;
  }

  if (running) {
    const mm = Math.floor(left / 60);
    const ss = String(left % 60).padStart(2, "0");
    return (
      <>
        <div className={s.between}>
          <h1 className={s.h1} style={{ fontSize: "1.5rem", margin: 0 }}>แบบทดสอบท้ายคอร์ส</h1>
          {exam.timeLimitMinutes ? <span className={`${s.badge} ${left < 60 ? s.badgeRed : s.badgeAmber}`} style={{ fontSize: "1rem" }}><Timer size={16} /> {mm}:{ss}</span> : null}
        </div>
        <div className={s.card}>
          <QuestionForm questions={qs} answers={answers} onChange={setAnswers} />
        </div>
        <div className={s.between}>
          <span className={s.tiny}>ตอบแล้ว {exam.questions.filter((q) => (answers[q.id] ?? "").trim()).length}/{exam.questions.length} ข้อ</span>
          <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={submit}>ส่งข้อสอบ</button>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className={s.h1} style={{ fontSize: "1.6rem" }}>แบบทดสอบท้ายคอร์ส</h1>
      {last && (
        <div className={last.status === "passed" ? s.success : last.status === "failed" ? s.notice : s.notice}>
          {last.status === "passed" && <><b>ยินดีด้วย สอบผ่านแล้ว!</b> คะแนน {last.score}/{last.max} ({last.percent}%) — ได้รับใบประกาศ{course.creditType === "CPE" ? ` และ ${course.credits} หน่วยกิต CPE` : ""}</>}
          {last.status === "failed" && <>คะแนน {last.score}/{last.max} ({last.percent}%) ยังไม่ผ่านเกณฑ์ {exam.passPercent}%</>}
          {last.status === "pending_grading" && <>ส่งข้อสอบแล้ว — มีข้อเขียนที่รอเจ้าหน้าที่ตรวจ (ส่วนที่ตรวจอัตโนมัติได้ {last.score} คะแนน) ผลจะแจ้งทางอีเมล</>}
        </div>
      )}
      {enrollment.completed ? (
        <div className={s.card} style={{ textAlign: "center" }}>
          <Award size={48} color="#737300" />
          <h2 className={s.h2} style={{ marginTop: 8 }}>เรียนจบคอร์สแล้ว</h2>
          <p className={s.muted}>คะแนนที่นับ {counted ?? "-"}% ({exam.gradingMethod === "last" ? "ครั้งล่าสุด" : exam.gradingMethod === "first" ? "ครั้งแรก" : exam.gradingMethod === "average" ? "เฉลี่ย" : "ครั้งที่ดีที่สุด"})</p>
          {enrollment.certificateCode && <Link href={`/learning/${course.id}/certificate`} className={`${s.btn} ${s.btnPrimary}`}><Award size={18} /> ดูใบประกาศ</Link>}
        </div>
      ) : (
        <div className={s.card}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "1.2rem" }}>
            {[
              ["จำนวนข้อ", `${exam.questions.length} ข้อ`],
              ["เกณฑ์ผ่าน", `${exam.passPercent}%`],
              ["เวลา", exam.timeLimitMinutes ? `${exam.timeLimitMinutes} นาที` : "ไม่จำกัด"],
              ["สิทธิ์ที่เหลือ", remaining == null ? "ไม่จำกัด" : `${remaining} / ${exam.maxAttempts}`],
            ].map(([k, v]) => (
              <div key={k} className={`${s.card} ${s.cardSand}`} style={{ padding: "0.9rem", textAlign: "center" }}>
                <div className={s.tiny}>{k}</div>
                <div style={{ fontWeight: 700, fontSize: "1.15rem" }}>{v}</div>
              </div>
            ))}
          </div>
          {attempts.length > 0 && (
            <div style={{ marginBottom: "1rem" }}>
              <div className={s.tiny} style={{ marginBottom: 4 }}>ประวัติการสอบ</div>
              {attempts.map((a, i) => (
                <div key={a.id} className={s.sumRow}>
                  <span>ครั้งที่ {i + 1} · {dateTh(a.submittedAt, true)}</span>
                  <span className={`${s.badge} ${a.status === "passed" ? s.badgeGreen : a.status === "failed" ? s.badgeRed : s.badgeAmber}`}>
                    {a.status === "pending_grading" ? "รอตรวจข้อเขียน" : `${a.percent}% ${a.status === "passed" ? "ผ่าน" : "ไม่ผ่าน"}`}
                  </span>
                </div>
              ))}
            </div>
          )}
          {pendingGrade ? (
            <div className={s.notice}>มีข้อสอบรอเจ้าหน้าที่ตรวจข้อเขียน — ทำซ้ำได้เมื่อได้รับผลแล้ว</div>
          ) : remaining === 0 ? (
            <div className={s.notice}>ใช้สิทธิ์สอบครบแล้ว กรุณาติดต่อเจ้าหน้าที่</div>
          ) : (
            <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={start}>{attempts.length ? "สอบอีกครั้ง" : "เริ่มทำแบบทดสอบ"}</button>
          )}
        </div>
      )}
    </>
  );
}
