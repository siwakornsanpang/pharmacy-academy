"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarPlus, FileUp, UserMinus, UserPlus } from "lucide-react";
import type { Course, Enrollment, GrantReason, Pharmacist } from "@/lib/mock/types";
import { Badge, Field, Modal, Progress, Segment, s } from "./ui";
import { useStore, newId } from "@/lib/store";
import { getStaff } from "@/lib/session";
import { dateTh, GRANT_REASON, GRANT_REASON_SHORT, toDateInput } from "@/lib/format";
import { confirmDialog, info, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";

/**
 * แท็บ "ผู้เรียน" ของคอร์ส — ดูผู้เรียน + ให้สิทธิ์เรียนด้วยมือ (ทีละคน / นำเข้ารายชื่อ), ขยายเวลา, ถอนสิทธิ์
 */
export function LearnersPanel({ course }: { course: Course }) {
  const [enrollments, setEnrollments] = useStore("enrollments");
  const [pharmacists] = useStore("pharmacists");
  const [, setCourses] = useStore("courses");
  const [modal, setModal] = useState<"add" | "import" | null>(null);
  const [extending, setExtending] = useState<Enrollment | null>(null);
  const [filter, setFilter] = useState<"all" | "self" | "manual">("all");

  const learners = enrollments.filter((e) => e.kind === "course" && e.refId === course.id);
  const active = learners.filter((e) => !e.revokedAt);
  const enrolledIds = new Set(active.map((e) => e.pharmacistId));
  const rows = learners.filter((e) => filter === "all" || (e.source ?? "self") === filter);
  const canGrant = course.status === "published";

  const grant = (people: Pharmacist[], reason: GrantReason, note: string, accessUntil: string | null) => {
    const fresh = people.filter((p) => !enrolledIds.has(p.id));
    if (course.maxStudents && active.length + fresh.length > course.maxStudents) {
      info("เกินจำนวนรับ", `คอร์สนี้รับได้ ${course.maxStudents} คน ตอนนี้มี ${active.length} คน เพิ่มได้อีก ${course.maxStudents - active.length} คน`);
      return false;
    }
    const now = new Date().toISOString();
    const by = getStaff()?.displayName ?? "admin";
    const added: Enrollment[] = fresh.map((p) => ({
      id: newId("en"),
      pharmacistId: p.id,
      kind: "course",
      refId: course.id,
      progress: 0,
      watchPercent: 0,
      completed: false,
      enrolledAt: now,
      completedAt: null,
      certificateCode: null,
      source: "manual",
      grantReason: reason,
      grantedBy: by,
      grantNote: note,
      accessUntil,
      revokedAt: null,
    }));
    setEnrollments((l) => [...added, ...l]);
    setCourses((l) => l.map((x) => (x.id === course.id ? { ...x, enrollments: x.enrollments + added.length } : x)));
    const skipped = people.length - fresh.length;
    toast(`ให้สิทธิ์เรียน ${added.length} คน${skipped ? ` (ข้าม ${skipped} คนที่มีสิทธิ์อยู่แล้ว)` : ""}`);
    return true;
  };

  const revoke = async (e: Enrollment) => {
    const p = pharmacists.find((x) => x.id === e.pharmacistId);
    const warn = e.source === "manual" ? undefined : "ผู้เรียนคนนี้ซื้อคอร์สเอง ถ้าต้องคืนเงิน ให้ดำเนินการที่เมนูคำขอคืนเงิน";
    if (!(await confirmDialog(`ถอนสิทธิ์เรียนของ ${p?.name}?`, warn, true))) return;
    setEnrollments((l) => l.map((x) => (x.id === e.id ? { ...x, revokedAt: new Date().toISOString() } : x)));
    setCourses((l) => l.map((x) => (x.id === course.id ? { ...x, enrollments: Math.max(0, x.enrollments - 1) } : x)));
    toast("ถอนสิทธิ์แล้ว");
  };

  const restore = (e: Enrollment) => {
    setEnrollments((l) => l.map((x) => (x.id === e.id ? { ...x, revokedAt: null } : x)));
    setCourses((l) => l.map((x) => (x.id === course.id ? { ...x, enrollments: x.enrollments + 1 } : x)));
    toast("คืนสิทธิ์แล้ว");
  };

  return (
    <>
      <div className={s.between} style={{ marginBottom: "0.8rem" }}>
        <Segment
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: `ทั้งหมด (${learners.length})` },
            { id: "self", label: `ซื้อ/สมัครเอง (${learners.filter((e) => (e.source ?? "self") === "self").length})` },
            { id: "manual", label: `เจ้าหน้าที่ให้สิทธิ์ (${learners.filter((e) => e.source === "manual").length})` },
          ]}
        />
        <div className={s.actions}>
          <button className={s.ghost} type="button" disabled={!canGrant} onClick={() => setModal("import")}><FileUp size={16} /> นำเข้ารายชื่อ</button>
          <button className={s.primary} type="button" disabled={!canGrant} onClick={() => setModal("add")}><UserPlus size={16} /> เพิ่มผู้เรียน</button>
        </div>
      </div>
      {!canGrant && <div className={s.notice} style={{ marginBottom: "0.8rem" }}>ให้สิทธิ์เรียนได้เมื่อคอร์สเผยแพร่แล้วเท่านั้น</div>}
      {course.maxStudents && (
        <p className={s.tiny} style={{ marginTop: 0 }}>จำนวนรับ {active.length} / {course.maxStudents} คน</p>
      )}

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr><th>เภสัชกร</th><th>ที่มาของสิทธิ์</th><th>ความคืบหน้า</th><th>ลงทะเบียน</th><th>สิทธิ์ถึง</th><th>สถานะ</th><th></th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className={s.empty}>ยังไม่มีผู้เรียน</td></tr>}
            {rows.map((e) => {
              const p = pharmacists.find((x) => x.id === e.pharmacistId);
              const revoked = Boolean(e.revokedAt);
              return (
                <tr key={e.id} style={revoked ? { opacity: 0.55 } : undefined}>
                  <td>
                    <Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link>
                    <div className={`${s.tiny} ${s.mono}`}>{p?.license}</div>
                  </td>
                  <td>
                    {e.source === "manual" ? (
                      <>
                        <Badge tone="info">{GRANT_REASON_SHORT[e.grantReason ?? "free"]}</Badge>
                        <div className={s.tiny}>โดย {e.grantedBy}{e.grantNote ? ` · ${e.grantNote}` : ""}</div>
                      </>
                    ) : (
                      <Badge tone="muted">ซื้อ/สมัครเอง</Badge>
                    )}
                  </td>
                  <td style={{ minWidth: 140 }}><div className={s.row}><Progress value={e.progress} /><span className={s.tiny}>{e.progress}%</span></div></td>
                  <td>{dateTh(e.enrolledAt)}</td>
                  <td>{dateTh(e.accessUntil ?? course.endAt)}{e.accessUntil && <div className={s.tiny}>ขยายเป็นรายคน</div>}</td>
                  <td>
                    {revoked ? <Badge tone="danger">ถอนสิทธิ์แล้ว</Badge> : e.completed ? <Badge tone="success">จบแล้ว</Badge> : <Badge tone="warning">กำลังเรียน</Badge>}
                    {e.certificateCode && <div className={`${s.tiny} ${s.mono}`}>{e.certificateCode}</div>}
                  </td>
                  <td className={s.right}>
                    <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                      {revoked ? (
                        <button className={`${s.ghost} ${s.small}`} type="button" onClick={() => restore(e)}>คืนสิทธิ์</button>
                      ) : (
                        <>
                          {!e.completed && <button className={s.iconBtn} type="button" title="ขยายเวลาเรียน" onClick={() => setExtending(e)}><CalendarPlus size={16} /></button>}
                          <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" title="ถอนสิทธิ์" onClick={() => revoke(e)}><UserMinus size={16} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modal === "add" && (
        <AddLearnersModal course={course} enrolledIds={enrolledIds} onClose={() => setModal(null)} onGrant={(ps, r, n, u) => grant(ps, r, n, u) && setModal(null)} />
      )}
      {modal === "import" && (
        <ImportLearnersModal course={course} enrolledIds={enrolledIds} onClose={() => setModal(null)} onGrant={(ps, r, n, u) => grant(ps, r, n, u) && setModal(null)} />
      )}
      {extending && (
        <ExtendModal
          enrollment={extending}
          course={course}
          onClose={() => setExtending(null)}
          onSave={(until) => {
            setEnrollments((l) => l.map((x) => (x.id === extending.id ? { ...x, accessUntil: until } : x)));
            setExtending(null);
            toast("ขยายเวลาแล้ว");
          }}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------
type GrantFn = (people: Pharmacist[], reason: GrantReason, note: string, accessUntil: string | null) => void;

function GrantFields({
  course,
  reason,
  setReason,
  note,
  setNote,
  until,
  setUntil,
}: {
  course: Course;
  reason: GrantReason;
  setReason: (r: GrantReason) => void;
  note: string;
  setNote: (n: string) => void;
  until: string;
  setUntil: (u: string) => void;
}) {
  return (
    <div className={s.grid2}>
      <Field label="เหตุผลที่ให้สิทธิ์ *">
        <select value={reason} onChange={(e) => setReason(e.target.value as GrantReason)}>
          {(Object.keys(GRANT_REASON) as GrantReason[]).map((k) => <option key={k} value={k}>{GRANT_REASON[k]}</option>)}
        </select>
      </Field>
      <Field label="สิทธิ์เรียนถึง" hint={`(ค่าเริ่มต้น = วันสิ้นสุดคอร์ส ${dateTh(course.endAt)})`}>
        <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
      </Field>
      <div style={{ gridColumn: "1 / -1" }}>
        <Field label="หมายเหตุ" hint="(เช่น เลขที่หนังสือ, ชื่อหน่วยงาน, เลขที่ใบเสร็จ)">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น รพ.ศิริราช รุ่น 1/2026 หนังสือที่ สภ 0123/2569" />
        </Field>
      </div>
    </div>
  );
}

function useGrantFields(course: Course) {
  const [reason, setReason] = useState<GrantReason>("organization");
  const [note, setNote] = useState("");
  const [until, setUntil] = useState(toDateInput(course.endAt));
  const untilIso = until && until !== toDateInput(course.endAt) ? new Date(until).toISOString() : null;
  return { reason, setReason, note, setNote, until, setUntil, untilIso };
}

function AddLearnersModal({ course, enrolledIds, onClose, onGrant }: { course: Course; enrolledIds: Set<string>; onClose: () => void; onGrant: GrantFn }) {
  const [pharmacists] = useStore("pharmacists");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const f = useGrantFields(course);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return pharmacists.filter((p) => p.name.toLowerCase().includes(t) || p.license.toLowerCase().includes(t)).slice(0, 8);
  }, [pharmacists, q]);
  const pickedList = pharmacists.filter((p) => picked.has(p.id));

  const toggle = (id: string) => {
    const n = new Set(picked);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setPicked(n);
  };

  return (
    <Modal
      title={`เพิ่มผู้เรียน — ${course.title}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" disabled={!picked.size} onClick={() => onGrant(pickedList, f.reason, f.note, f.untilIso)}>
            ให้สิทธิ์เรียน {picked.size} คน
          </button>
        </>
      }
    >
      <div className={s.stack}>
        <Field label="ค้นหาเภสัชกร" hint="(ชื่อ หรือ เลข ภ.)">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="พิมพ์ชื่อหรือเลข ภ." />
        </Field>
        {results.length > 0 && (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <tbody>
                {results.map((p) => {
                  const has = enrolledIds.has(p.id);
                  return (
                    <tr key={p.id}>
                      <td style={{ width: 36 }}><input type="checkbox" disabled={has} checked={picked.has(p.id)} onChange={() => toggle(p.id)} /></td>
                      <td>{p.name}<div className={s.tiny}>{p.workplace}</div></td>
                      <td className={s.mono}>{p.license}</td>
                      <td>{has ? <Badge tone="muted">มีสิทธิ์อยู่แล้ว</Badge> : p.status === "inactive" ? <Badge tone="warning">บัญชีปิดอยู่</Badge> : null}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pickedList.length > 0 && (
          <div className={s.row}>
            <span className={s.muted}>เลือกแล้ว:</span>
            {pickedList.map((p) => (
              <span key={p.id} className={s.chip}>{p.name} <button type="button" onClick={() => toggle(p.id)}>×</button></span>
            ))}
          </div>
        )}
        <GrantFields course={course} {...f} />
      </div>
    </Modal>
  );
}

const IMPORT_SAMPLE = `ภ.20000
ภ.20917
ภ.21834
ภ.22751
ภ.99999`;

function ImportLearnersModal({ course, enrolledIds, onClose, onGrant }: { course: Course; enrolledIds: Set<string>; onClose: () => void; onGrant: GrantFn }) {
  const [pharmacists] = useStore("pharmacists");
  const [text, setText] = useState(IMPORT_SAMPLE);
  const f = useGrantFields(course);

  const parsed = useMemo(() => {
    const codes = [...new Set(text.split(/[\n,;\t]+/).map((x) => x.trim()).filter(Boolean))];
    const norm = (x: string) => x.replace(/^ภ\.?/, "").replace(/\D/g, "");
    return codes.map((code) => {
      const p = pharmacists.find((x) => norm(x.license) === norm(code));
      return { code, p, status: !p ? "notfound" : enrolledIds.has(p.id) ? "exists" : "ok" } as const;
    });
  }, [text, pharmacists, enrolledIds]);
  const ok = parsed.filter((r) => r.status === "ok");

  return (
    <Modal
      title={`นำเข้ารายชื่อผู้เรียน — ${course.title}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" disabled={!ok.length} onClick={() => onGrant(ok.map((r) => r.p!), f.reason, f.note, f.untilIso)}>
            ให้สิทธิ์เรียน {ok.length} คน
          </button>
        </>
      }
    >
      <div className={s.stack}>
        <div className={s.dropzone} onClick={() => toast("เลือกไฟล์ Excel/CSV (mockup — วางรายชื่อด้านล่างแทน)", "info")}>
          <FileUp size={22} />
          <div>ลากไฟล์ Excel / CSV ที่มีคอลัมน์ “เลข ภ.” มาวาง หรือคลิกเพื่อเลือก</div>
          <div className={s.tiny}>หรือวางเลข ภ. ด้านล่าง บรรทัดละ 1 คน</div>
        </div>
        <Field label="เลข ภ. (ตัวอย่าง)">
          <textarea className={s.mono} style={{ minHeight: 110 }} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <div className={s.row}>
          <Badge tone="success">พร้อมให้สิทธิ์ {ok.length}</Badge>
          <Badge tone="muted">มีสิทธิ์อยู่แล้ว {parsed.filter((r) => r.status === "exists").length}</Badge>
          <Badge tone="danger">ไม่พบเลข ภ. {parsed.filter((r) => r.status === "notfound").length}</Badge>
        </div>
        <div className={s.tableWrap} style={{ maxHeight: 220 }}>
          <table className={s.table}>
            <thead><tr><th>เลข ภ.</th><th>ชื่อ</th><th>ผลตรวจ</th></tr></thead>
            <tbody>
              {parsed.map((r) => (
                <tr key={r.code}>
                  <td className={s.mono}>{r.code}</td>
                  <td>{r.p?.name ?? "—"}</td>
                  <td>{r.status === "ok" ? <Badge tone="success">พร้อม</Badge> : r.status === "exists" ? <Badge tone="muted">มีสิทธิ์อยู่แล้ว</Badge> : <Badge tone="danger">ไม่พบในระบบ</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <GrantFields course={course} {...f} />
      </div>
    </Modal>
  );
}

function ExtendModal({ enrollment, course, onClose, onSave }: { enrollment: Enrollment; course: Course; onClose: () => void; onSave: (until: string) => void }) {
  const [pharmacists] = useStore("pharmacists");
  const p = pharmacists.find((x) => x.id === enrollment.pharmacistId);
  const current = enrollment.accessUntil ?? course.endAt;
  const [until, setUntil] = useState(toDateInput(current));
  return (
    <Modal
      title={`ขยายเวลาเรียน — ${p?.name}`}
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={() => (until ? onSave(new Date(until).toISOString()) : toast("กรุณาเลือกวันที่", "warning"))}>บันทึก</button>
        </>
      }
    >
      <div className={s.stack}>
        <p className={s.muted} style={{ margin: 0 }}>สิทธิ์ปัจจุบันถึง {dateTh(current)} · ความคืบหน้า {enrollment.progress}%</p>
        <Field label="ขยายสิทธิ์เรียนถึง"><input type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
