"use client";

import { useState } from "react";
import { Mail, Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import type { Announcement, Course } from "@/lib/mock/types";
import { Badge, Field, Modal, s } from "./ui";
import { useStore, newId } from "@/lib/store";
import { getStaff } from "@/lib/session";
import { dateTh, num } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

/** แท็บ "ประกาศ" ของคอร์ส — แจ้งผู้เรียนเฉพาะคอร์สนี้ ปักหมุดได้ ส่งอีเมลแจ้งได้ */
export function AnnouncementsPanel({ course }: { course: Course }) {
  const [items, setItems] = useStore("announcements");
  const [enrollments] = useStore("enrollments");
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [isNew, setIsNew] = useState(false);

  const mine = items
    .filter((a) => a.courseId === course.id)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  const learners = enrollments.filter((e) => e.kind === "course" && e.refId === course.id && !e.revokedAt).length;

  const save = (a: Announcement, sendEmail: boolean) => {
    const saved = { ...a, emailed: a.emailed || sendEmail };
    setItems((l) => (isNew ? [saved, ...l] : l.map((x) => (x.id === saved.id ? saved : x))));
    setEditing(null);
    toast(sendEmail ? `ประกาศแล้ว และส่งอีเมลถึงผู้เรียน ${num(learners)} คน (mockup)` : "บันทึกประกาศแล้ว");
  };

  return (
    <>
      <div className={s.between} style={{ marginBottom: "0.8rem" }}>
        <span className={s.muted}>ประกาศจะแสดงในหน้าคอร์สของผู้เรียน ({num(learners)} คน) — ประกาศที่ปักหมุดอยู่บนสุด</span>
        <button
          className={s.primary}
          type="button"
          onClick={() => {
            setIsNew(true);
            setEditing({ id: newId("an"), courseId: course.id, title: "", body: "", pinned: false, emailed: false, author: getStaff()?.displayName ?? "admin", createdAt: new Date().toISOString() });
          }}
        >
          <Plus size={16} /> เขียนประกาศ
        </button>
      </div>

      {mine.length === 0 && <div className={`${s.empty} ${s.center}`} style={{ padding: "2rem" }}>ยังไม่มีประกาศในคอร์สนี้</div>}
      {mine.map((a) => (
        <div key={a.id} className={s.card} style={a.pinned ? { borderColor: "#cfc89a", background: "#fdfcf3" } : undefined}>
          <div className={s.between} style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <div className={s.row} style={{ marginBottom: 4 }}>
                {a.pinned && <Badge tone="brand">📌 ปักหมุด</Badge>}
                <span className={s.strong}>{a.title}</span>
              </div>
              <p style={{ margin: "0.3rem 0", whiteSpace: "pre-line" }}>{a.body}</p>
              <div className={s.row}>
                <span className={s.tiny}>โดย {a.author} · {dateTh(a.createdAt, true)}</span>
                {a.emailed && <Badge tone="info"><Mail size={12} /> ส่งอีเมลแล้ว</Badge>}
              </div>
            </div>
            <div className={s.actions}>
              <button className={s.iconBtn} type="button" title={a.pinned ? "เลิกปักหมุด" : "ปักหมุด"} onClick={() => setItems((l) => l.map((x) => (x.id === a.id ? { ...x, pinned: !x.pinned } : x)))}>
                {a.pinned ? <PinOff size={16} /> : <Pin size={16} />}
              </button>
              <button className={s.iconBtn} type="button" title="แก้ไข" onClick={() => { setIsNew(false); setEditing(a); }}><Pencil size={16} /></button>
              <button
                className={`${s.iconBtn} ${s.dangerIcon}`}
                type="button"
                title="ลบ"
                onClick={async () => {
                  if (await confirmDialog(`ลบประกาศ "${a.title}"?`, undefined, true)) setItems((l) => l.filter((x) => x.id !== a.id));
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      ))}

      {editing && <AnnouncementModal initial={editing} isNew={isNew} learners={learners} onClose={() => setEditing(null)} onSave={save} />}
    </>
  );
}

function AnnouncementModal({
  initial,
  isNew,
  learners,
  onClose,
  onSave,
}: {
  initial: Announcement;
  isNew: boolean;
  learners: number;
  onClose: () => void;
  onSave: (a: Announcement, sendEmail: boolean) => void;
}) {
  const [a, setA] = useState(initial);
  const [sendEmail, setSendEmail] = useState(isNew);
  const submit = () => {
    if (!a.title.trim() || !a.body.trim()) return toast("กรุณากรอกหัวข้อและข้อความ", "warning");
    onSave(a, sendEmail);
  };
  return (
    <Modal
      title={isNew ? "เขียนประกาศ" : "แก้ไขประกาศ"}
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={submit}>{isNew ? "ประกาศ" : "บันทึก"}</button>
        </>
      }
    >
      <div className={s.stack}>
        <Field label="หัวข้อ *"><input value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} placeholder="เช่น เปิดให้ทำข้อสอบแล้ว" /></Field>
        <Field label="ข้อความ *"><textarea style={{ minHeight: 140 }} value={a.body} onChange={(e) => setA({ ...a, body: e.target.value })} /></Field>
        <label className={s.check}><input type="checkbox" checked={a.pinned} onChange={(e) => setA({ ...a, pinned: e.target.checked })} /> ปักหมุดไว้บนสุด</label>
        <label className={s.check}>
          <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} /> ส่งอีเมลแจ้งผู้เรียนในคอร์สนี้ ({num(learners)} คน)
          {initial.emailed && <span className={s.tiny}>(เคยส่งแล้ว)</span>}
        </label>
      </div>
    </Modal>
  );
}
