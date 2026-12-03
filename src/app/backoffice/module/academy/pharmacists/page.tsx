"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, Award, Download, GraduationCap, UserCheck, UserX } from "lucide-react";
import { Badge, Page, PageHeader, Progress, StatCard, Stats, s } from "@/components/ui";
import { CYCLE_STATUS, cpeCycle } from "@/lib/rules";
import { useStore } from "@/lib/store";
import { dateTh, num } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
const PAGE = 12;

export default function PharmacistsPage() {
  const [pharmacists, setPharmacists] = useStore("pharmacists");
  const [enrollments] = useStore("enrollments");
  const [credits] = useStore("creditRecords");
  const [cpe] = useStore("cpeSettings");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [cycle, setCycle] = useState("");
  const cycles = useMemo(() => new Map(pharmacists.map((p) => [p.id, cpeCycle(p, credits, cpe)])), [pharmacists, credits, cpe]);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return pharmacists.filter(
      (p) =>
        (!status || p.status === status) &&
        (!cycle || cycles.get(p.id)?.status === cycle) &&
        (!t || p.name.toLowerCase().includes(t) || p.license.toLowerCase().includes(t) || p.email.toLowerCase().includes(t)),
    );
  }, [pharmacists, q, status, cycle, cycles]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const view = rows.slice((page - 1) * PAGE, page * PAGE);


  const toggle = async (id: string) => {
    const p = pharmacists.find((x) => x.id === id)!;
    const next = p.status === "active" ? "inactive" : "active";
    if (!(await confirmDialog(next === "inactive" ? `ปิดการใช้งานบัญชี ${p.name}?` : `เปิดการใช้งานบัญชี ${p.name}?`, undefined, next === "inactive"))) return;
    setPharmacists((list) => list.map((x) => (x.id === id ? { ...x, status: next } : x)));
    toast("อัปเดตสถานะแล้ว");
  };

  return (
    <Page>
      <PageHeader
        title="เภสัชกร"
        subtitle="ผู้เรียนในระบบ — ค้นหาจากชื่อ เลขใบอนุญาต (ภ.) หรืออีเมล"
        crumbs={[{ label: "เภสัชกร" }]}
        actions={
          <button className={s.ghost} type="button" onClick={() => toast("ส่งออก CSV (mockup)", "info")}>
            <Download size={16} /> ส่งออก CSV
          </button>
        }
      />
      <Stats>
        <StatCard icon={<GraduationCap size={22} />} label="เภสัชกรทั้งหมด" value={num(pharmacists.length)} />
        <StatCard icon={<UserCheck size={22} />} label="ใช้งานอยู่" value={num(pharmacists.filter((p) => p.status === "active").length)} />
        <StatCard icon={<UserX size={22} />} label="ปิดการใช้งาน" value={num(pharmacists.filter((p) => p.status === "inactive").length)} />
        <StatCard icon={<Award size={22} />} label="ไม่ถึงขั้นต่ำรายปี" value={num([...cycles.values()].filter((c) => c.status === "year_short").length)} hint={`ขั้นต่ำ ${cpe.minPerYear} หน่วยกิต/ปี (นับจาก Academy)`} />
        <StatCard icon={<AlertTriangle size={22} />} label="ใกล้หมดรอบ ยังไม่ครบ" value={num([...cycles.values()].filter((c) => c.status === "at_risk").length)} hint={`รอบ พ.ศ. ${[...cycles.values()][0]?.label ?? ""}`} />
      </Stats>

      <div className={s.toolbar}>
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="ค้นหาชื่อ, เลข ภ., อีเมล" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">ทุกสถานะ</option>
          <option value="active">ใช้งานอยู่</option>
          <option value="inactive">ปิดการใช้งาน</option>
        </select>
        <select value={cycle} onChange={(e) => { setCycle(e.target.value); setPage(1); }}>
          <option value="">สถานะรอบ CPE ทั้งหมด</option>
          {Object.entries(CYCLE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>ชื่อ - นามสกุล</th>
              <th>เลข ภ.</th>
              <th>สถานที่ทำงาน</th>
              <th className={s.center}>คอร์ส/บทความ</th>
              <th>CPE (Academy) รอบนี้</th>
              <th>สมัครเมื่อ</th>
              <th>สถานะ</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {view.length === 0 && (
              <tr><td colSpan={9} className={s.empty}>ไม่พบรายการ</td></tr>
            )}
            {view.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link className={s.link} href={`${A}/pharmacists/${p.id}`}>{p.name}</Link>
                  <div className={s.tiny}>{p.email}</div>
                </td>
                <td className={s.mono}>{p.license}</td>
                <td>{p.workplace}</td>
                <td className={s.center}>{enrollments.filter((e) => e.pharmacistId === p.id).length}</td>
                <td style={{ minWidth: 170 }}>
                  {(() => {
                    const cy = cycles.get(p.id)!;
                    return (
                      <>
                        <div className={s.between}><span className={s.tiny}>{cy.earned} / {cy.target}</span><Badge tone={CYCLE_STATUS[cy.status].tone}>{CYCLE_STATUS[cy.status].label}</Badge></div>
                        <Progress value={cy.percent} />
                        <div className={s.tiny}>ปีนี้ {cy.thisYear.earned}/{cpe.minPerYear} · รอบ {cy.label}</div>
                      </>
                    );
                  })()}
                </td>
                <td>{dateTh(p.joinedAt)}</td>
                <td>{p.status === "active" ? <Badge tone="success">ใช้งานอยู่</Badge> : <Badge tone="muted">ปิดการใช้งาน</Badge>}</td>
                <td className={s.right}>
                  <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                    <Link className={`${s.ghost} ${s.small}`} href={`${A}/pharmacists/${p.id}`}>ดูข้อมูล</Link>
                    <button className={`${s.danger} ${s.small}`} type="button" onClick={() => toggle(p.id)}>
                      {p.status === "active" ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={s.pager}>
        <span>แสดง {rows.length === 0 ? 0 : (page - 1) * PAGE + 1}–{Math.min(page * PAGE, rows.length)} จาก {rows.length}</span>
        <div className={s.actions}>
          <button className={s.ghost} type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>ก่อนหน้า</button>
          <button className={s.ghost} type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>ถัดไป</button>
        </div>
      </div>
    </Page>
  );
}
