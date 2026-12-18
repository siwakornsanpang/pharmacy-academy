"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Award, BadgeCheck, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronUp, Clock, FileCheck2, Lock, Megaphone, Play, PlayCircle, Share2, Star, Users, X } from "lucide-react";
import { FaGraduationCap } from "react-icons/fa";
import m from "@/web/meeting/meetingDetail.module.css";
import s from "@/web/academy.module.css";
import { LESSON_TYPE_LABEL, LessonTypeIcon, baht } from "@/web/academy-ui";
import { courseCover, courseMinutes, durationLabel } from "@/web/academy";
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
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [copied, setCopied] = useState(false);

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

  const btn = `${m.registerBtn} ${m.btnActive} ThaiFont`;
  const cta = (() => {
    if (enrollment?.completed)
      return (
        <>
          <div className={s.success} style={{ marginBottom: 12 }}><BadgeCheck size={16} style={{ verticalAlign: "-3px" }} /> เรียนจบคอร์สนี้แล้ว</div>
          {enrollment.certificateCode && <button type="button" className={btn} onClick={() => router.push(`/learning/${c.id}/certificate`)}>ดูใบประกาศ</button>}
          <button type="button" className={`${m.shareLinkBtn} ThaiFont`} onClick={() => router.push(`/learning/${c.id}/learn`)}><PlayCircle size={18} /><span>ทบทวนบทเรียน</span></button>
        </>
      );
    if (enrollment)
      return (
        <>
          <div style={{ marginBottom: 14 }}>
            <div className={s.between}><span className={s.tiny}>ความคืบหน้าของคุณ</span><strong style={{ color: "#737300" }}>{enrollment.progress}%</strong></div>
            <div className={s.progress} style={{ marginTop: 6 }}><div style={{ width: `${enrollment.progress}%` }} /></div>
          </div>
          <button type="button" className={btn} onClick={() => router.push(`/learning/${c.id}/learn`)}>{enrollment.progress ? "เรียนต่อ" : "เริ่มเรียน"}</button>
        </>
      );
    if (pending)
      return (
        <>
          <div className={s.notice} style={{ marginBottom: 12 }}>
            <b>รอตรวจสอบการชำระเงิน</b>
            <br />
            คำสั่งซื้อ {pending.orderNo} — เจ้าหน้าที่จะตรวจสลิปและเปิดสิทธิ์เรียนให้
          </div>
          <button type="button" className={`${m.shareLinkBtn} ThaiFont`} onClick={() => router.push("/learning/mine?tab=orders")}><span>ดูคำสั่งซื้อ</span></button>
        </>
      );
    if (closed) return <button type="button" className={`${m.registerBtn} ${m.btnDisabled} ThaiFont`} disabled>ปิดรับสมัครแล้ว</button>;
    if (full) return <button type="button" className={`${m.registerBtn} ${m.btnDisabled} ThaiFont`} disabled>ที่นั่งเต็มแล้ว</button>;
    if (c.price === 0) return <button type="button" className={btn} onClick={enrollFree}>ลงทะเบียนเรียนฟรี</button>;
    return <button type="button" className={btn} onClick={() => router.push(`/learning/${c.id}/checkout`)}>ซื้อคอร์สนี้ · {baht(c.price)}</button>;
  })();

  const restDetails = c.details.split("\n").filter((l) => !l.trim().startsWith("•") && !/วัตถุประสงค์/.test(l)).join("\n").trim();
  const aboutText = restDetails.startsWith(c.summary) ? restDetails : [c.summary, restDetails].filter(Boolean).join("\n\n");
  const videoLesson = c.lessons.find((l) => (l.type ?? "video") === "video");

  return (
    <div className={m.pageWrapper}>
      <div className={m.banner} style={{ backgroundImage: `url("${courseCover(c.id)}")` }}>
        <div className={m.bannerOverlay}>
          <button type="button" onClick={() => router.push("/learning/courses")} className={m.backBtn}>
            <ChevronLeft size={20} />
            <span>กลับสู่หน้ารวม</span>
          </button>
          <div className={m.bannerContent}>
            <div className={s.row} style={{ marginBottom: 10 }}>
              <span className={s.badge} style={{ background: cat?.color ?? "#737300", color: "#fff" }}>{cat?.name}</span>
              {c.batch && <span className={s.badge} style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}>รุ่นที่ {c.batch}</span>}
            </div>
            <h1 className={`${m.bannerTitle} ThaiFont`}>{c.title}</h1>
            <div className={m.bannerMeta}>
              <div className={m.metaItem}><Users size={18} /><span>{c.instructor}</span></div>
              <div className={m.metaItem}><Clock size={18} /><span>{durationLabel(minutes)}</span></div>
              <div className={m.metaItem}><FileCheck2 size={18} /><span>{c.lessons.length} บทเรียน{c.exam ? " + แบบทดสอบ" : ""}</span></div>
              {c.rating > 0 && <div className={m.metaItem}><Star size={18} fill="#f6c23e" color="#f6c23e" /><span>{c.rating} ({c.enrollments.toLocaleString()} ผู้เรียน)</span></div>}
            </div>
          </div>
        </div>
      </div>

      <div className={m.contentSection}>
        <div className={m.container}>
          <div className={m.mainGrid}>
            <div className={m.leftCol}>
              {notices.length > 0 && enrollment && (
                <section className={m.sectionCard} style={{ background: "#fafbef" }}>
                  <h2 className="ThaiFont"><Megaphone size={20} style={{ verticalAlign: "-3px" }} /> ประกาศจากผู้สอน</h2>
                  <div className={m.divider}></div>
                  {notices.slice(0, 2).map((n) => (
                    <div key={n.id} style={{ marginTop: 8 }}>
                      <b>{n.pinned ? "📌 " : ""}{n.title}</b>
                      <div className={s.muted}>{n.body}</div>
                    </div>
                  ))}
                </section>
              )}

              <section className={m.sectionCard}>
                <h2 className="ThaiFont">รายละเอียด</h2>
                <div className={m.divider}></div>
                <p className={`${m.description} ThaiFont`} style={{ whiteSpace: "pre-line" }}>{aboutText}</p>
                {outcomes.length > 0 && (
                  <>
                    <h3 className="ThaiFont" style={{ marginTop: "1.5rem" }}>สิ่งที่จะได้เรียนรู้</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.7rem", marginTop: "0.8rem" }}>
                      {outcomes.map((o) => (
                        <div key={o} className={s.check}><CheckCircle2 size={18} /> {o}</div>
                      ))}
                    </div>
                  </>
                )}
              </section>

              <section className={m.sectionCard}>
                <div className={m.collapsibleHeader} onClick={() => setOutlineOpen((v) => !v)}>
                  <h2 className="ThaiFont">เนื้อหาคอร์ส <span className={s.tiny} style={{ fontWeight: 400 }}>· {c.lessons.length} บท · {durationLabel(minutes)}</span></h2>
                  {outlineOpen ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                </div>
                {outlineOpen && (
                  <>
                    <div className={m.divider}></div>
                    <div className={m.documentList}>
                      {c.lessons.map((l, i) => {
                        const v = videos.find((x) => x.id === l.videoId);
                        const len = l.type === "article" ? `อ่าน ${l.readMinutes ?? 5} นาที` : l.type === "link" ? (l.liveStartAt ? `คลาสสด ${dateTh(l.liveStartAt, true)}` : "ลิงก์ภายนอก") : v ? duration(v.durationSec) : "—";
                        return (
                          <div key={l.id} className={m.documentItem}>
                            <div className={m.documentInfo}>
                              <span className={m.documentIcon} style={{ display: "grid", placeItems: "center" }}><LessonTypeIcon type={l.type} size={22} /></span>
                              <div className={m.documentMeta}>
                                <span className={`${m.documentName} ThaiFont`}>{l.title.replace(/^บทที่ \d+:\s*/, `บทที่ ${i + 1}: `)}</span>
                                <span className={m.documentSize}>
                                  {LESSON_TYPE_LABEL[l.type ?? "video"]} · {len}
                                  {l.videoQuestions.length > 0 && (l.type ?? "video") === "video" && ` · คำถามระหว่างดู ${l.videoQuestions.length} ข้อ`}
                                  {l.quiz?.questions.length ? ` · คำถามท้ายบท ${l.quiz.questions.length} ข้อ` : ""}
                                </span>
                              </div>
                            </div>
                            {!enrollment && <Lock size={16} color="#9ca3af" />}
                          </div>
                        );
                      })}
                      {c.exam && (
                        <div className={m.documentItem}>
                          <div className={m.documentInfo}>
                            <span className={m.documentIcon} style={{ display: "grid", placeItems: "center" }}><Award size={22} /></span>
                            <div className={m.documentMeta}>
                              <span className={`${m.documentName} ThaiFont`}>แบบทดสอบท้ายคอร์ส</span>
                              <span className={m.documentSize}>
                                {c.exam.questions.length} ข้อ · ผ่าน {c.exam.passPercent}%{c.exam.timeLimitMinutes ? ` · ${c.exam.timeLimitMinutes} นาที` : ""}
                                {c.exam.maxAttempts ? ` · ทำได้ ${c.exam.maxAttempts} ครั้ง` : " · ทำซ้ำได้ไม่จำกัด"}
                              </span>
                            </div>
                          </div>
                          {!enrollment && <Lock size={16} color="#9ca3af" />}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>

              <section className={m.sectionCard}>
                <h2 className="ThaiFont">เงื่อนไขการเรียนจบ</h2>
                <div className={m.divider}></div>
                <ul className={s.factList} style={{ margin: 0 }}>
                  {videoLesson && (
                    <li><CheckCircle2 size={18} /> ดูวิดีโอให้ถึง {videoRules(videoLesson).minWatchPercent}% ของแต่ละบท{videoRules(videoLesson).preventSkip ? " (กรอข้ามไม่ได้)" : ""}</li>
                  )}
                  {isSequential(c) && <li><CheckCircle2 size={18} /> เรียนตามลำดับ — จบบทก่อนหน้าจึงเปิดบทถัดไป</li>}
                  {c.lessons.some((l) => l.quiz?.questions.length) && <li><CheckCircle2 size={18} /> ผ่านคำถามท้ายบท</li>}
                  {c.exam && <li><CheckCircle2 size={18} /> สอบผ่านแบบทดสอบท้ายคอร์ส ≥ {c.exam.passPercent}%</li>}
                  {c.hasCertificate && <li><Award size={18} /> ได้รับใบประกาศ{c.creditType === "CPE" ? ` และ ${c.credits} หน่วยกิต CPE` : ""}</li>}
                </ul>
              </section>
            </div>

            <aside className={m.rightCol}>
              {c.creditType === "CPE" && (
                <section className={`${m.sectionCard} ${m.cpeCard}`}>
                  <h3 className="ThaiFont">หน่วยกิตการศึกษาต่อเนื่อง (CPE)</h3>
                  <div className={m.cpeCardContent}>
                    <div className={m.cpeCardIconWrapper}><FaGraduationCap className={m.cpeCardIcon} /></div>
                    <div className={m.cpeCardTextWrapper}>
                      <span className={m.cpeCardValue}><strong>{c.credits}</strong> <span className={m.cpeCardUnitLabel}>หน่วยกิต</span></span>
                      <span className={m.cpeCardLabel}>เมื่อเรียนจบและสอบผ่านตามเงื่อนไข</span>
                    </div>
                  </div>
                </section>
              )}

              <section className={`${m.sectionCard} ${m.registrationCard}`}>
                <h3 className="ThaiFont">ค่าลงทะเบียน</h3>
                <div className={`${s.price} ${c.price === 0 ? s.priceFree : ""}`} style={{ margin: "0.4rem 0 1rem" }}>{c.price > 0 ? baht(c.price) : "เรียนฟรี"}</div>
                <ul className={s.factList}>
                  {c.hasCertificate && <li><BadgeCheck size={18} /> ใบประกาศเมื่อเรียนจบ</li>}
                  <li><Clock size={18} /> เรียนได้ถึง {dateTh(c.endAt)}</li>
                  {c.enrollDeadline && <li><CalendarDays size={18} /> ปิดรับสมัคร {dateTh(c.enrollDeadline)}</li>}
                  <li><Users size={18} /> ผู้เรียน {c.enrollments.toLocaleString()}{c.maxStudents != null ? ` / ${c.maxStudents.toLocaleString()} คน (ว่างอีก ${Math.max(0, c.maxStudents - c.enrollments).toLocaleString()})` : " คน"}</li>
                </ul>
                {cta}
                {pv && (
                  <button type="button" className={`${m.shareLinkBtn} ThaiFont`} onClick={() => setPreview(true)}><Play size={18} /><span>ดูตัวอย่างคอร์ส</span></button>
                )}
                <button
                  type="button"
                  className={`${m.shareLinkBtn} ThaiFont`}
                  onClick={() => {
                    void navigator.clipboard?.writeText(window.location.href);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? <Check size={18} /> : <Share2 size={18} />}
                  <span>{copied ? "คัดลอกลิงก์สำเร็จ!" : "คัดลอกลิงก์"}</span>
                </button>
              </section>
            </aside>
          </div>
        </div>
      </div>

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
