"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Award, BadgeCheck, CalendarDays, CheckCircle2, Clock, FileCheck2, Lock, Megaphone, Play, PlayCircle, Star, Users, X } from "lucide-react";
import s from "@/web/academy.module.css";
import { AcademySubnav, LESSON_TYPE_LABEL, LessonTypeIcon, baht } from "@/web/academy-ui";
import { coverSvg, courseMinutes, durationLabel } from "@/web/academy";
import { activeEnrollment, createEnrollment, pendingOrder } from "@/web/learner";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { isSequential, videoRules } from "@/lib/rules";
import { dateTh, duration } from "@/lib/format";
import { toast } from "@/lib/alert";

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [categories] = useStore("categories");
  const [videos] = useStore("videos");
  const [enrollments] = useStore("enrollments");
  const [orders] = useStore("orders");
  const [announcements] = useStore("announcements");
  const [preview, setPreview] = useState(false);

  const c = courses.find((x) => x.id === id && x.status === "published");
  if (!c) {
    return (
      <div className={s.container} style={{ padding: "4rem 0" }}>
        <h1 className={s.h1}>ไม่พบคอร์สนี้</h1>
        <p className={s.muted}>คอร์สอาจยังไม่เผยแพร่หรือถูกปิดแล้ว</p>
        <Link href="/learning/courses" className={`${s.btn} ${s.btnPrimary}`}>ดูคอร์สทั้งหมด</Link>
      </div>
    );
  }

  const cat = categories.find((x) => x.id === c.categoryId);
  const enrollment = activeEnrollment(enrollments, member?.id, c.id);
  const pending = pendingOrder(orders, member?.id, c.id);
  const minutes = courseMinutes(c, videos);
  const outcomes = c.details.split("\n").filter((l) => l.trim().startsWith("•")).map((l) => l.replace(/^\s*•\s*/, ""));
  const now = new Date().toISOString();
  const closed = (c.enrollDeadline && c.enrollDeadline < now) || (c.endAt && c.endAt < now);
  const full = c.maxStudents != null && c.enrollments >= c.maxStudents;
  const pv = videos.find((v) => v.id === c.previewVideoId);
  const notices = announcements.filter((a) => a.courseId === c.id).sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const enrollFree = () => {
    if (!member) return;
    createEnrollment(member.id, c);
    toast("ลงทะเบียนเรียบร้อย เริ่มเรียนได้เลย");
    router.push(`/learning/${c.id}/learn`);
  };

  const cta = (() => {
    if (enrollment?.completed)
      return (
        <div className={s.stack}>
          <div className={s.success}><BadgeCheck size={16} /> เรียนจบคอร์สนี้แล้ว</div>
          {enrollment.certificateCode && <Link href={`/learning/${c.id}/certificate`} className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`}><Award size={18} /> ดูใบประกาศ</Link>}
          <Link href={`/learning/${c.id}/learn`} className={`${s.btn} ${s.btnGhost} ${s.btnBlock}`}>ทบทวนบทเรียน</Link>
        </div>
      );
    if (enrollment)
      return (
        <div className={s.stack}>
          <div>
            <div className={s.between}><span className={s.tiny}>ความคืบหน้า</span><strong>{enrollment.progress}%</strong></div>
            <div className={s.progress}><div style={{ width: `${enrollment.progress}%` }} /></div>
          </div>
          <Link href={`/learning/${c.id}/learn`} className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`}><PlayCircle size={18} /> {enrollment.progress ? "เรียนต่อ" : "เริ่มเรียน"}</Link>
        </div>
      );
    if (pending)
      return (
        <div className={s.stack}>
          <div className={s.notice}>
            <b>รอตรวจสอบการชำระเงิน</b>
            <br />
            คำสั่งซื้อ {pending.orderNo} — เจ้าหน้าที่จะตรวจสลิปและเปิดสิทธิ์เรียนให้
          </div>
          <Link href="/learning/mine?tab=orders" className={`${s.btn} ${s.btnGhost} ${s.btnBlock}`}>ดูคำสั่งซื้อ</Link>
        </div>
      );
    if (closed) return <button className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`} disabled>ปิดรับสมัครแล้ว</button>;
    if (full) return <button className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`} disabled>ที่นั่งเต็มแล้ว</button>;
    if (c.price === 0)
      return <button className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`} type="button" onClick={enrollFree}>ลงทะเบียนเรียนฟรี</button>;
    return <Link href={`/learning/${c.id}/checkout`} className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`}>ซื้อคอร์สนี้</Link>;
  })();

  return (
    <div>
      <AcademySubnav />
      <section className={s.hero}>
        <div className={`${s.container} ${s.heroGrid}`}>
          <div>
            <div className={s.crumbs} style={{ color: "#cdcaa5" }}>
              <Link href="/learning" style={{ color: "#cdcaa5" }}>Academy</Link> / <Link href={`/learning/courses?category=${encodeURIComponent(cat?.name ?? "")}`} style={{ color: "#cdcaa5" }}>{cat?.name}</Link>
            </div>
            <div className={s.row}>
              <span className={s.badge} style={{ background: cat?.color ?? "#737300", color: "#fff" }}>{cat?.name}</span>
              {c.creditType === "CPE" && <span className={s.badge} style={{ background: "#f6c23e", color: "#3d3d00" }}>{c.credits} หน่วยกิต CPE</span>}
              {c.batch && <span className={s.badge} style={{ background: "rgba(255,255,255,0.15)", color: "#fff" }}>รุ่นที่ {c.batch}</span>}
            </div>
            <h1 className={s.heroTitle}>{c.title}</h1>
            <p className={s.heroSub}>{c.summary}</p>
            <div className={s.heroMeta}>
              <span><Users size={16} /> {c.instructor}</span>
              <span><Clock size={16} /> {durationLabel(minutes)}</span>
              <span><FileCheck2 size={16} /> {c.lessons.length} บทเรียน</span>
              {c.rating > 0 && <span><Star size={16} fill="#f6c23e" color="#f6c23e" /> {c.rating} ({c.enrollments.toLocaleString()} ผู้เรียน)</span>}
            </div>
          </div>
          <div className={s.heroCover}>
            <img src={coverSvg(c.title, c.cover)} alt="" />
            {pv && (
              <button type="button" className={s.playBadge} onClick={() => setPreview(true)}>
                <div style={{ textAlign: "center" }}>
                  <div className={s.playCircle} style={{ margin: "0 auto 8px" }}><Play size={26} fill="currentColor" /></div>
                  ดูตัวอย่างคอร์ส
                </div>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className={s.section}>
        <div className={`${s.container} ${s.grid21}`}>
          <div className={s.stack} style={{ gap: "1.75rem" }}>
            {notices.length > 0 && enrollment && (
              <div className={`${s.card} ${s.cardSand}`}>
                <div className={s.h3}><Megaphone size={18} style={{ verticalAlign: "-3px" }} /> ประกาศจากผู้สอน</div>
                {notices.slice(0, 2).map((n) => (
                  <div key={n.id} style={{ marginTop: 8 }}>
                    <b>{n.pinned ? "📌 " : ""}{n.title}</b>
                    <div className={s.muted}>{n.body}</div>
                  </div>
                ))}
              </div>
            )}

            {outcomes.length > 0 && (
              <div className={s.card}>
                <h2 className={s.h2}>สิ่งที่จะได้เรียนรู้</h2>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.7rem" }}>
                  {outcomes.map((o) => (
                    <div key={o} className={s.check}><CheckCircle2 size={18} /> {o}</div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className={s.between} style={{ marginBottom: "0.8rem" }}>
                <h2 className={s.h2} style={{ margin: 0 }}>เนื้อหาคอร์ส</h2>
                <span className={s.tiny}>{c.lessons.length} บท · {durationLabel(minutes)}{c.exam ? " · แบบทดสอบท้ายคอร์ส" : ""}</span>
              </div>
              <div className={s.outline}>
                {c.lessons.map((l, i) => {
                  const v = videos.find((x) => x.id === l.videoId);
                  const len = l.type === "article" ? `อ่าน ${l.readMinutes ?? 5} นาที` : l.type === "link" ? (l.liveStartAt ? `คลาสสด ${dateTh(l.liveStartAt, true)}` : "ลิงก์ภายนอก") : v ? duration(v.durationSec) : "—";
                  return (
                    <div key={l.id} className={s.outlineItem}>
                      <div className={s.outlineIcon}><LessonTypeIcon type={l.type} /></div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500 }}>{l.title.replace(/^บทที่ \d+:\s*/, `บทที่ ${i + 1}: `)}</div>
                        <div className={s.tiny}>
                          {LESSON_TYPE_LABEL[l.type ?? "video"]} · {len}
                          {l.videoQuestions.length > 0 && (l.type ?? "video") === "video" && ` · คำถามระหว่างดู ${l.videoQuestions.length} ข้อ`}
                          {l.quiz?.questions.length ? ` · คำถามท้ายบท ${l.quiz.questions.length} ข้อ` : ""}
                        </div>
                      </div>
                      {!enrollment && <Lock size={16} color="#9ca3af" />}
                    </div>
                  );
                })}
                {c.exam && (
                  <div className={s.outlineItem}>
                    <div className={s.outlineIcon}><Award size={18} /></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>แบบทดสอบท้ายคอร์ส</div>
                      <div className={s.tiny}>
                        {c.exam.questions.length} ข้อ · ผ่าน {c.exam.passPercent}%{c.exam.timeLimitMinutes ? ` · ${c.exam.timeLimitMinutes} นาที` : ""}
                        {c.exam.maxAttempts ? ` · ทำได้ ${c.exam.maxAttempts} ครั้ง` : " · ทำซ้ำได้ไม่จำกัด"}
                      </div>
                    </div>
                    {!enrollment && <Lock size={16} color="#9ca3af" />}
                  </div>
                )}
              </div>
            </div>

            <div className={s.card}>
              <h2 className={s.h2}>เงื่อนไขการเรียนจบ</h2>
              <ul className={s.factList} style={{ margin: 0 }}>
                {c.lessons.some((l) => (l.type ?? "video") === "video") && (
                  <li><CheckCircle2 size={18} /> ดูวิดีโอให้ถึง {videoRules(c.lessons.find((l) => (l.type ?? "video") === "video")!).minWatchPercent}% ของแต่ละบท{videoRules(c.lessons[0]).preventSkip ? " (กรอข้ามไม่ได้)" : ""}</li>
                )}
                {isSequential(c) && <li><CheckCircle2 size={18} /> เรียนตามลำดับ — จบบทก่อนหน้าจึงเปิดบทถัดไป</li>}
                {c.lessons.some((l) => l.quiz?.questions.length) && <li><CheckCircle2 size={18} /> ผ่านคำถามท้ายบท</li>}
                {c.exam && <li><CheckCircle2 size={18} /> สอบผ่านแบบทดสอบท้ายคอร์ส ≥ {c.exam.passPercent}%</li>}
                {c.hasCertificate && <li><Award size={18} /> ได้รับใบประกาศ{c.creditType === "CPE" ? ` และ ${c.credits} หน่วยกิต CPE` : ""}</li>}
              </ul>
            </div>

            <div className={s.card}>
              <h2 className={s.h2}>รายละเอียด</h2>
              <p style={{ whiteSpace: "pre-line", margin: 0, color: "#4b5563", lineHeight: 1.8 }}>{c.details}</p>
            </div>
          </div>

          <aside className={`${s.card} ${s.buyBox}`}>
            <div className={`${s.price} ${c.price === 0 ? s.priceFree : ""}`}>{c.price > 0 ? baht(c.price) : "เรียนฟรี"}</div>
            <ul className={s.factList}>
              {c.creditType === "CPE" && <li><Award size={18} /> {c.credits} หน่วยกิต CPE</li>}
              {c.hasCertificate && <li><BadgeCheck size={18} /> ใบประกาศเมื่อเรียนจบ</li>}
              <li><FileCheck2 size={18} /> {c.lessons.length} บทเรียน{c.exam ? " + แบบทดสอบ" : ""}</li>
              <li><Clock size={18} /> เรียนได้ถึง {dateTh(c.endAt)}</li>
              {c.enrollDeadline && <li><CalendarDays size={18} /> ปิดรับสมัคร {dateTh(c.enrollDeadline)}</li>}
              {c.maxStudents != null && <li><Users size={18} /> รับ {c.maxStudents.toLocaleString()} คน (เหลือ {Math.max(0, c.maxStudents - c.enrollments).toLocaleString()})</li>}
            </ul>
            {cta}
          </aside>
        </div>
      </section>

      {preview && pv && (
        <div onClick={() => setPreview(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 2000, display: "grid", placeItems: "center", padding: "1rem" }}>
          <div className={s.player} style={{ width: "min(900px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setPreview(false)} style={{ position: "absolute", top: 12, right: 12, color: "#fff", background: "none", border: 0, cursor: "pointer" }}><X /></button>
            <div className={s.playerCenter}>
              <div style={{ fontSize: "2.4rem" }}>▶</div>
              <div>ตัวอย่างคอร์ส: {pv.name}</div>
              <div className={s.tiny} style={{ color: "#a8a488" }}>Vimeo #{pv.resourceId} · {duration(pv.durationSec)} (mock player)</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
