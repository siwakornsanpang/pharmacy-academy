"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, Award, BookOpen, Download, Send, Settings2, Users } from "lucide-react";
import { Badge, Card, Field, Modal, Page, PageHeader, Progress, StatCard, Stats, Tabs, s } from "@/components/ui";
import { CYCLE_STATUS, cpeCycle, currentCycle, reportOverdueDays, thaiYear } from "@/lib/rules";
import { codeForYear } from "@/lib/mock/data";
import type { CpeSettings } from "@/lib/mock/types";
import { useStore } from "@/lib/store";
import { dateTh, num } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
type Tab = "records" | "people" | "sources";

export default function CreditsPage() {
  const [records, setRecords] = useStore("creditRecords");
  const [cpe, setCpe] = useStore("cpeSettings");
  const [editRules, setEditRules] = useState(false);
  const [cycleFilter, setCycleFilter] = useState("");
  const [pharmacists] = useStore("pharmacists");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const type = "CPE";
  const [tab, setTab] = useState<Tab>("records");
  const [q, setQ] = useState("");
  const [report, setReport] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return records
      .filter((r) => r.type === type && (!report || r.reportStatus === report))
      .filter((r) => {
        if (!t) return true;
        const p = pharmacists.find((x) => x.id === r.pharmacistId);
        return p?.name.toLowerCase().includes(t) || p?.license.toLowerCase().includes(t) || r.refTitle.toLowerCase().includes(t);
      })
      .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  }, [records, pharmacists, type, q, report]);

  const scoped = records.filter((r) => r.type === type);
  const thisMonth = scoped.filter((r) => r.earnedAt >= "2026-12-01").reduce((n, r) => n + r.credits, 0);
  const thisYear = scoped.filter((r) => r.earnedAt >= "2026-01-01").reduce((n, r) => n + r.credits, 0);
  const sources = [
    ...courses.filter((c) => c.creditType !== "none").map((c) => ({ kind: "course" as const, id: c.id, title: c.title, type: c.creditType, credits: c.credits, codes: c.activityCodes, status: c.status })),
    ...articles.filter((a) => a.creditType !== "none").map((a) => ({ kind: "article" as const, id: a.id, title: a.title, type: a.creditType, credits: a.credits, codes: a.activityCodes, status: a.status })),
  ].filter((x) => x.type === type);

  const yr = new Date().getFullYear();
  const pendingIds = rows.filter((r) => r.reportStatus === "pending").map((r) => r.id);
  const submit = async () => {
    const ids = selected.size ? [...selected] : pendingIds;
    if (!ids.length) return toast("ไม่มีรายการรอส่ง", "info");
    if (!(await confirmDialog(`ส่งรายงานหน่วยกิต ${ids.length} รายการ?`, "ระบบจริงจะส่งข้อมูลไปยังศูนย์การศึกษาต่อเนื่องทางเภสัชศาสตร์ (CCPE) / ส่งออกไฟล์ตามแบบฟอร์มที่กำหนด"))) return;
    setRecords((l) => l.map((r) => (ids.includes(r.id) ? { ...r, reportStatus: "submitted" } : r)));
    setSelected(new Set());
    toast("ส่งรายงานแล้ว");
  };

  return (
    <Page wide>
      <PageHeader
        title="CPE"
        subtitle="รายงานและจัดการหน่วยกิตการศึกษาต่อเนื่องของเภสัชกร"
        crumbs={[{ label: "CPE" }]}
        actions={
          <>
            <button className={s.ghost} type="button" onClick={() => setEditRules(true)}><Settings2 size={16} /> ตั้งค่ากฎ CPE</button>
            <button className={s.ghost} type="button" onClick={() => toast("ส่งออกรายงาน Excel (mockup)", "info")}><Download size={16} /> ส่งออกรายงาน</button>
            <button className={s.primary} type="button" onClick={submit}><Send size={16} /> ส่งรายงาน{selected.size ? ` (${selected.size})` : "ที่รอส่งทั้งหมด"}</button>
          </>
        }
      />

      <Stats>
        <StatCard icon={<Award size={22} />} label="หน่วยกิตออกเดือนนี้" value={num(thisMonth)} />
        <StatCard icon={<Award size={22} />} label="หน่วยกิตรวมปีนี้" value={num(thisYear)} />
        <StatCard icon={<Users size={22} />} label="เภสัชกรที่ได้รับ" value={new Set(scoped.map((r) => r.pharmacistId)).size} />
        <StatCard icon={<BookOpen size={22} />} label="คอร์ส/บทความที่มีหน่วยกิต" value={sources.length} />
        <StatCard icon={<Send size={22} />} label="รอส่งรายงาน" value={scoped.filter((r) => r.reportStatus === "pending").length} />
        <StatCard icon={<AlertTriangle size={22} />} label="เกินกำหนดส่ง" value={scoped.filter((r) => reportOverdueDays(r, cpe) > 0).length} hint={`ต้องส่งภายใน ${cpe.reportWithinDays} วัน`} />
      </Stats>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: "records", label: "รายการหน่วยกิตที่ออก" }, { id: "people", label: "สะสมรายบุคคล" }, { id: "sources", label: "คอร์ส / บทความที่ให้หน่วยกิต" }]} />

      {tab === "records" && (
        <>
          <div className={s.toolbar}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อ, เลข ภ., คอร์ส/บทความ" />
            <select value={report} onChange={(e) => setReport(e.target.value)}>
              <option value="">สถานะการส่งทั้งหมด</option>
              <option value="pending">รอส่ง</option>
              <option value="submitted">ส่งแล้ว</option>
            </select>
          </div>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th style={{ width: 36 }}>
                    <input
                      type="checkbox"
                      checked={pendingIds.length > 0 && pendingIds.every((id) => selected.has(id))}
                      onChange={(e) => setSelected(e.target.checked ? new Set(pendingIds) : new Set())}
                    />
                  </th>
                  <th>วันที่</th><th>เภสัชกร</th><th>เลข ภ.</th><th>คอร์ส / บทความ</th><th>ประเภท</th><th className={s.center}>หน่วยกิต</th><th>รหัสกิจกรรม</th><th>ส่งรายงาน</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={9} className={s.empty}>ไม่พบรายการ</td></tr>}
                {rows.map((r) => {
                  const p = pharmacists.find((x) => x.id === r.pharmacistId);
                  return (
                    <tr key={r.id}>
                      <td>
                        {r.reportStatus === "pending" && (
                          <input
                            type="checkbox"
                            checked={selected.has(r.id)}
                            onChange={(e) => {
                              const n = new Set(selected);
                              if (e.target.checked) n.add(r.id);
                              else n.delete(r.id);
                              setSelected(n);
                            }}
                          />
                        )}
                      </td>
                      <td>{dateTh(r.earnedAt)}</td>
                      <td><Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link></td>
                      <td className={s.mono}>{p?.license}</td>
                      <td>
                        {r.refTitle}
                        <div className={s.tiny}>{r.source === "course" ? "คอร์ส" : "บทความ"}</div>
                      </td>
                      <td><Badge tone={r.type === "CPE" ? "brand" : "info"}>{r.type}</Badge></td>
                      <td className={s.center}>{r.credits}</td>
                      <td className={s.mono}>{r.activityCode || <Badge tone="danger">ไม่มีรหัสของปีนั้น</Badge>}</td>
                      <td>{r.reportStatus === "submitted" ? <Badge tone="success">ส่งแล้ว</Badge> : reportOverdueDays(r, cpe) > 0 ? <Badge tone="danger">เกินกำหนด {reportOverdueDays(r, cpe)} วัน</Badge> : <Badge tone="warning">รอส่ง</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "people" && <PeopleTab cycleFilter={cycleFilter} setCycleFilter={setCycleFilter} />}

      {tab === "sources" && (
        <Card title="คอร์สและบทความที่ให้หน่วยกิต" sub="รหัสกิจกรรมต้องขอใหม่ทุกปี — ระบบเตือนตั้งแต่ ต.ค. ถ้ายังไม่มีรหัสของปีหน้า แก้ไขได้ที่หน้าคอร์ส / บทความ">
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>ชื่อ</th><th>ประเภท</th><th>หน่วยกิต</th><th>รหัสปี {thaiYear(yr)}</th><th>รหัสปี {thaiYear(yr + 1)}</th><th className={s.center}>ออกไปแล้ว</th><th></th></tr></thead>
              <tbody>
                {sources.map((x) => (
                  <tr key={x.id}>
                    <td>{x.title} <div className={s.tiny}>{x.kind === "course" ? "คอร์ส" : "บทความ"} · {x.status === "published" ? "เผยแพร่" : x.status === "draft" ? "ฉบับร่าง" : "เก็บถาวร"}</div></td>
                    <td><Badge tone={x.type === "CPE" ? "brand" : "info"}>{x.type}</Badge></td>
                    <td>{x.credits}</td>
                    <td className={s.mono}>{codeForYear(x.codes, yr) ?? <Badge tone="danger">ยังไม่มี</Badge>}</td>
                    <td className={s.mono}>{codeForYear(x.codes, yr + 1) ?? (x.status === "published" ? <Badge tone="warning">ยังไม่มี</Badge> : "—")}</td>
                    <td className={s.center}>{records.filter((r) => r.refId === x.id).length} คน</td>
                    <td className={s.right}><Link className={`${s.ghost} ${s.small}`} href={`${A}/${x.kind === "course" ? `courses/${x.id}/edit` : `articles/${x.id}`}`}>แก้ไข</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {editRules && (
        <RulesModal
          initial={cpe}
          onClose={() => setEditRules(false)}
          onSave={(v) => {
            setCpe(v);
            setEditRules(false);
            toast("บันทึกกฎ CPE แล้ว");
          }}
        />
      )}
    </Page>
  );
}

function PeopleTab({ cycleFilter, setCycleFilter }: { cycleFilter: string; setCycleFilter: (v: string) => void }) {
  const [pharmacists] = useStore("pharmacists");
  const [records] = useStore("creditRecords");
  const [cpe] = useStore("cpeSettings");
  const rows = pharmacists
    .map((p) => ({ p, cy: cpeCycle(p, records, cpe) }))
    .filter((x) => !cycleFilter || x.cy.status === cycleFilter)
    .sort((a, b) => a.cy.earned - b.cy.earned);
  const cyc = currentCycle(cpe);
  return (
    <>
      <div className={s.toolbar}>
        <select value={cycleFilter} onChange={(e) => setCycleFilter(e.target.value)}>
          <option value="">ทุกสถานะ</option>
          {Object.entries(CYCLE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <span className={s.muted}>รอบ พ.ศ. {cyc.label} (เหลือ {cyc.monthsLeft} เดือน) · เกณฑ์ ≥ {cpe.targetCredits} หน่วยกิต/รอบ และ ≥ {cpe.minPerYear} หน่วยกิต/ปี · เรียงจากสะสมน้อยสุด</span>
        <button className={s.ghost} type="button" style={{ marginLeft: "auto" }} onClick={() => toast(`ส่งอีเมลเตือน ${rows.length} คน (mockup)`, "info")}>ส่งอีเมลเตือน</button>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>เภสัชกร</th><th>เลข ภ.</th><th>สะสมในรอบ</th><th className={s.center}>ขาดอีก</th>{cyc && Array.from({ length: Math.min(new Date().getFullYear(), cyc.endYear) - cyc.startYear + 1 }, (_, i) => <th key={i} className={s.center}>ปี {thaiYear(cyc.startYear + i)}</th>)}<th>สถานะ</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={10} className={s.empty}>ไม่มีรายการ</td></tr>}
            {rows.map(({ p, cy }) => (
              <tr key={p.id}>
                <td><Link className={s.link} href={`${A}/pharmacists/${p.id}`}>{p.name}</Link></td>
                <td className={s.mono}>{p.license}</td>
                <td style={{ minWidth: 150 }}><div className={s.tiny}>{cy.earned} / {cy.target}</div><Progress value={cy.percent} /></td>
                <td className={s.center}>{cy.remaining}</td>
                {cy.years.map((y) => (
                  <td key={y.year} className={s.center} style={{ color: y.ok ? "#2f7d5b" : cy.shortYears.includes(y.year) ? "#b91c1c" : "#a16207" }}>
                    {y.earned}/{cpe.minPerYear}
                  </td>
                ))}
                <td><Badge tone={CYCLE_STATUS[cy.status].tone}>{CYCLE_STATUS[cy.status].label}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.tiny}>นับเฉพาะหน่วยกิตที่ได้จาก Pharmacy Academy — ยอดสะสมจริงของเภสัชกร (รวมผู้จัดอื่น) อยู่ในระบบของ ศศภ. จึงใช้เป็นข้อมูลประกอบ/เตือน ไม่ใช่ตัดสินว่าผ่านเกณฑ์</p>
    </>
  );
}

function RulesModal({ initial, onClose, onSave }: { initial: CpeSettings; onClose: () => void; onSave: (v: CpeSettings) => void }) {
  const [v, setV] = useState(initial);
  const n = (k: keyof CpeSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: Number(e.target.value) });
  return (
    <Modal
      title="ตั้งค่ากฎ CPE"
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={() => (v.targetCredits > 0 && v.cycleYears > 0 ? onSave(v) : toast("ค่าต้องมากกว่า 0", "warning"))}>บันทึก</button>
        </>
      }
    >
      <div className={s.stack}>
        <div className={s.grid2}>
          <Field label="หน่วยกิตที่ต้องสะสมต่อรอบ"><input type="number" min={1} value={v.targetCredits} onChange={n("targetCredits")} /></Field>
          <Field label="ความยาวรอบ (ปี)"><input type="number" min={1} value={v.cycleYears} onChange={n("cycleYears")} /></Field>
          <Field label="ขั้นต่ำต่อปี (หน่วยกิต)"><input type="number" min={0} value={v.minPerYear} onChange={n("minPerYear")} /></Field>
          <Field label="ปีเริ่มรอบแรก (พ.ศ.)"><input type="number" value={v.firstCycleStartYear + 543} onChange={(e) => setV({ ...v, firstCycleStartYear: Number(e.target.value) - 543 })} /></Field>
          <Field label="เตือนเมื่อรอบเหลือเวลา (เดือน)"><input type="number" min={0} value={v.warnMonthsBeforeEnd} onChange={n("warnMonthsBeforeEnd")} /></Field>
          <Field label="ต้องส่งรายงานภายใน (วัน หลังออกหน่วยกิต)"><input type="number" min={1} value={v.reportWithinDays} onChange={n("reportWithinDays")} /></Field>
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={v.requireActivityCode} onChange={(e) => setV({ ...v, requireActivityCode: e.target.checked })} />
          คอร์ส/บทความ CPE ต้องมีรหัสกิจกรรมของปีปัจจุบันก่อนเผยแพร่
        </label>
        <div className={s.notice}>100 หน่วยกิต/5 ปี และขั้นต่ำปีละ 10 หน่วยกิต อิงข้อบังคับสภาเภสัชกรรม พ.ศ. 2559 · รอบเดียวกันทั้งประเทศ (รอบแรก 2558–2562) · “ส่งรายงานภายใน 30 วัน” ตั้งเองใน mockup — ต้องยืนยันค่าปัจจุบันกับ ศศภ.</div>
      </div>
    </Modal>
  );
}
