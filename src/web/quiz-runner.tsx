"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import type { Question } from "@/lib/mock/types";
import s from "./academy.module.css";

/** สุ่มลำดับแบบคงที่ต่อรอบ (seed) เพื่อไม่ให้สลับใหม่ทุกครั้งที่ render */
function seeded<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let h = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 16807) % 2147483647;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function useShuffled(questions: Question[], shuffleQ: boolean, shuffleO: boolean, seed: number) {
  return useMemo(() => {
    const qs = shuffleQ ? seeded(questions, seed) : questions;
    return qs.map((q, i) => (shuffleO && q.type === "MULTIPLE_CHOICE" ? { ...q, options: seeded(q.options, seed + i + 7) } : q));
  }, [questions, shuffleQ, shuffleO, seed]);
}

/** แสดงคำถามชุดหนึ่งให้ตอบ — ใช้กับคำถามท้ายบทและข้อสอบท้ายคอร์ส */
export function QuestionForm({
  questions,
  answers,
  onChange,
  reveal,
}: {
  questions: Question[];
  answers: Record<string, string>;
  onChange: (a: Record<string, string>) => void;
  reveal?: boolean;
}) {
  return (
    <div className={s.stack} style={{ gap: "1.3rem" }}>
      {questions.map((q, i) => {
        const correct = q.options.find((o) => o.isCorrect)?.id;
        return (
          <div key={q.id}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              {i + 1}. {q.text} <span className={s.tiny}>({q.score} คะแนน)</span>
            </div>
            {q.type === "FREE_TEXT" ? (
              <textarea
                className={s.input}
                style={{ minHeight: 110 }}
                value={answers[q.id] ?? ""}
                disabled={reveal}
                onChange={(e) => onChange({ ...answers, [q.id]: e.target.value })}
                placeholder="พิมพ์คำตอบ (ข้อเขียนจะส่งให้เจ้าหน้าที่ตรวจ)"
              />
            ) : (
              q.options.map((o) => {
                const chosen = answers[q.id] === o.id;
                const cls = reveal ? (o.id === correct ? s.optionRight : chosen ? s.optionWrong : "") : chosen ? s.optionOn : "";
                return (
                  <button key={o.id} type="button" className={`${s.option} ${cls}`} disabled={reveal} onClick={() => onChange({ ...answers, [q.id]: o.id })}>
                    {reveal && o.id === correct ? <CheckCircle2 size={18} color="#1f7a45" /> : reveal && chosen ? <XCircle size={18} color="#dc2626" /> : chosen ? <CheckCircle2 size={18} color="#737300" /> : <Circle size={18} color="#9ca3af" />}
                    {o.text}
                  </button>
                );
              })
            )}
          </div>
        );
      })}
    </div>
  );
}
