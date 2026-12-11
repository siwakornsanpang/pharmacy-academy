"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Circle, FastForward, Pause, Play, RotateCcw, XCircle } from "lucide-react";
import type { Lesson, LessonProgress, Question, Video } from "@/lib/mock/types";
import { videoRules } from "@/lib/rules";
import { duration } from "@/lib/format";
import s from "./academy.module.css";

/**
 * เครื่องเล่นวิดีโอจำลอง (ระบบจริงใช้ Vimeo player)
 * - ห้ามกรอข้ามส่วนที่ยังไม่ดู (ถ้าตั้งไว้)
 * - ดูต่อจากจุดเดิม
 * - คำถามเด้งตามวินาที วิดีโอหยุดจนกว่าจะตอบ
 * - บันทึกความคืบหน้าเป็นระยะ
 */
export function VideoPlayer({
  lesson,
  video,
  progress,
  onSave,
}: {
  lesson: Lesson;
  video: Video;
  progress: LessonProgress;
  onSave: (patch: Partial<LessonProgress>) => void;
}) {
  const rules = videoRules(lesson);
  const total = video.durationSec;
  const [time, setTime] = useState(rules.resumePlayback ? progress.lastPositionSec : 0);
  const [maxWatched, setMaxWatched] = useState(progress.maxWatchedSec);
  const [answers, setAnswers] = useState<Record<string, string>>(progress.videoAnswers);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [popup, setPopup] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string>("");
  const [revealed, setRevealed] = useState(false);
  const [warn, setWarn] = useState("");
  const timeRef = useRef(time);
  const maxRef = useRef(progress.maxWatchedSec);
  const lastSaved = useRef(0);

  const threshold = Math.floor((total * rules.minWatchPercent) / 100);
  const allAnswered = lesson.videoQuestions.every((q) => answers[q.id]);

  const persist = (t: number, m: number, a: Record<string, string>) => {
    const done = m >= threshold && lesson.videoQuestions.every((q) => a[q.id]);
    onSave({ lastPositionSec: Math.floor(t), maxWatchedSec: Math.floor(m), videoAnswers: a, contentDone: progress.contentDone || done });
  };

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const prev = timeRef.current;
      let next = Math.min(total, prev + 0.25 * speed);
      // คำถามที่ยังไม่ตอบในช่วงที่เพิ่งผ่าน
      const q = lesson.videoQuestions.find((x) => !answers[x.id] && (x.atSeconds ?? 0) > prev && (x.atSeconds ?? 0) <= next);
      if (q) {
        next = q.atSeconds ?? next;
        setPlaying(false);
        setPopup(q);
        setPicked("");
        setRevealed(false);
      }
      timeRef.current = next;
      setTime(next);
      const nm = Math.max(maxRef.current, next);
      maxRef.current = nm;
      setMaxWatched(nm);
      if (nm - lastSaved.current >= 15 || next >= total || q) {
        lastSaved.current = nm;
        persist(next, nm, answers);
      }
      if (next >= total) setPlaying(false);
    }, 250);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, answers, total]);

  const pause = () => {
    setPlaying(false);
    persist(timeRef.current, maxWatched, answers);
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    let t = ((e.clientX - r.left) / r.width) * total;
    if (rules.preventSkip && t > maxWatched + 1) {
      t = maxWatched;
      setWarn("ห้ามกรอข้ามส่วนที่ยังไม่ได้ดู — เลื่อนไปได้ถึงจุดที่ดูแล้วเท่านั้น");
      setTimeout(() => setWarn(""), 2500);
    }
    timeRef.current = t;
    setTime(t);
  };

  const answer = () => {
    if (!popup) return;
    if (!picked.trim()) return;
    if (popup.type === "FREE_TEXT") {
      submitAnswer();
      return;
    }
    setRevealed(true);
  };
  const submitAnswer = () => {
    if (!popup) return;
    const a = { ...answers, [popup.id]: picked };
    setAnswers(a);
    setPopup(null);
    persist(timeRef.current, maxWatched, a);
    setPlaying(true);
  };

  const pct = (x: number) => (total ? (x / total) * 100 : 0);
  const watchedPct = Math.round(pct(maxWatched));
  const correct = popup?.options.find((o) => o.isCorrect)?.id;

  return (
    <div className={s.stack}>
      <div className={s.player}>
        <div className={s.playerCenter}>
          <div style={{ fontSize: "2.6rem" }}>🎬</div>
          <div style={{ fontWeight: 600 }}>{video.name}</div>
          <div className={s.tiny} style={{ color: "#a8a488" }}>Vimeo #{video.resourceId} (mock player)</div>
          {!playing && !popup && (
            <button type="button" className={`${s.btn} ${s.btnPrimary}`} style={{ marginTop: 16 }} onClick={() => (time >= total ? (timeRef.current = 0, setTime(0), setPlaying(true)) : setPlaying(true))}>
              {time >= total ? <><RotateCcw size={18} /> ดูอีกครั้ง</> : time > 0 ? <><Play size={18} /> เล่นต่อจาก {duration(Math.floor(time))}</> : <><Play size={18} /> เริ่มดู</>}
            </button>
          )}
        </div>

        {popup && (
          <div className={s.popup}>
            <div className={s.row} style={{ marginBottom: 10 }}>
              <span className={`${s.badge} ${s.badgeAmber}`}>คำถามระหว่างวิดีโอ · {duration(popup.atSeconds ?? 0)}</span>
              <span className={s.tiny}>วิดีโอหยุดจนกว่าจะตอบ</span>
            </div>
            <div style={{ fontWeight: 600, fontSize: "1.1rem", marginBottom: 12 }}>{popup.text}</div>
            {popup.type === "FREE_TEXT" ? (
              <textarea className={s.input} style={{ minHeight: 100 }} value={picked} onChange={(e) => setPicked(e.target.value)} placeholder="พิมพ์คำตอบสั้น ๆ" />
            ) : (
              popup.options.map((o) => {
                const cls = revealed ? (o.id === correct ? s.optionRight : o.id === picked ? s.optionWrong : "") : picked === o.id ? s.optionOn : "";
                return (
                  <button key={o.id} type="button" className={`${s.option} ${cls}`} disabled={revealed} onClick={() => setPicked(o.id)}>
                    {revealed && o.id === correct ? <CheckCircle2 size={18} color="#1f7a45" /> : revealed && o.id === picked ? <XCircle size={18} color="#dc2626" /> : <Circle size={18} color={picked === o.id ? "#737300" : "#9ca3af"} />}
                    {o.text}
                  </button>
                );
              })
            )}
            {revealed && (
              <p style={{ margin: "0.4rem 0 0.8rem", color: picked === correct ? "#1f7a45" : "#b91c1c", fontWeight: 600 }}>
                {picked === correct ? "ถูกต้อง!" : "ยังไม่ถูก — คำตอบที่ถูกแสดงด้วยสีเขียว"}
              </p>
            )}
            <div className={s.row} style={{ justifyContent: "flex-end" }}>
              {revealed ? (
                <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={submitAnswer}>เล่นวิดีโอต่อ</button>
              ) : (
                <button type="button" className={`${s.btn} ${s.btnPrimary}`} disabled={!picked.trim()} onClick={answer}>ส่งคำตอบ</button>
              )}
            </div>
          </div>
        )}

        <div className={s.controls}>
          <div className={s.track} onClick={seek} title={rules.preventSkip ? "เลื่อนได้ถึงจุดที่ดูแล้ว" : "คลิกเพื่อเลื่อน"}>
            <div className={s.trackWatched} style={{ width: `${pct(maxWatched)}%` }} />
            <div className={s.trackPlayed} style={{ width: `${pct(time)}%` }} />
            {lesson.videoQuestions.map((q) => (
              <span key={q.id} className={s.trackMark} style={{ left: `${pct(q.atSeconds ?? 0)}%`, background: answers[q.id] ? "#8fd19e" : "#f6c23e" }} />
            ))}
          </div>
          <div className={s.ctlRow}>
            <button type="button" className={s.ctlBtn} onClick={() => (playing ? pause() : setPlaying(true))} disabled={Boolean(popup)}>
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <span>{duration(Math.floor(time))} / {duration(total)}</span>
            <span style={{ marginLeft: "auto", opacity: 0.85 }}>{rules.preventSkip ? "🔒 ห้ามกรอ" : ""}</span>
            {[1, 1.5, 2].map((x) => (
              <button key={x} type="button" className={s.ctlBtn} style={{ opacity: speed === x ? 1 : 0.6, fontWeight: speed === x ? 700 : 400 }} onClick={() => setSpeed(x)}>{x}x</button>
            ))}
            <button type="button" className={s.ctlBtn} style={{ opacity: speed === 40 ? 1 : 0.6 }} onClick={() => setSpeed(40)} title="เร่งเพื่อเดโม mockup">
              <FastForward size={16} /> เดโม
            </button>
          </div>
        </div>
      </div>
      {warn && <div className={s.notice}>{warn}</div>}
      <div>
        <div className={s.between}>
          <span className={s.tiny}>ดูแล้ว {watchedPct}% — ต้องดูถึง {rules.minWatchPercent}%{lesson.videoQuestions.length ? ` และตอบคำถามระหว่างวิดีโอให้ครบ (${lesson.videoQuestions.filter((q) => answers[q.id]).length}/${lesson.videoQuestions.length})` : ""}</span>
          {progress.contentDone || (maxWatched >= threshold && allAnswered) ? <span className={`${s.badge} ${s.badgeGreen}`}>ดูวิดีโอครบแล้ว</span> : null}
        </div>
        <div className={s.progress} style={{ marginTop: 6 }}><div style={{ width: `${Math.min(100, (watchedPct / rules.minWatchPercent) * 100)}%` }} /></div>
      </div>
    </div>
  );
}
