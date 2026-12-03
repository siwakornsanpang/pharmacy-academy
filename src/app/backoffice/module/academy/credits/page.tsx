"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, BookOpen, Download, Send, Users } from "lucide-react";
import { Badge, Card, Page, PageHeader, Segment, StatCard, Stats, Tabs, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { dateTh, num } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
type Tab = "records" | "sources";

export default function CreditsPage() {
  const [records, setRecords] = useStore("creditRecords");
  const [pharmacists] = useStore("pharmacists");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const [type, setType] = useState<"all" | "CPE" | "CME">("all");
  const [tab, setTab] = useState<Tab>("records");
  const [q, setQ] = useState("");
  const [report, setReport] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return records
      .filter((r) => (type === "all" || r.type === type) && (!report || r.reportStatus === report))
      .filter((r) => {
        if (!t) return true;
        const p = pharmacists.find((x) => x.id === r.pharmacistId);
        return p?.name.toLowerCase().includes(t) || p?.license.toLowerCase().includes(t) || r.refTitle.toLowerCase().includes(t);
      })
      .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  }, [records, pharmacists, type, q, report]);

  const scoped = records.filter((r) => type === "all" || r.type === type);
  const thisMonth = scoped.filter((r) => r.earnedAt >= "2026-12-01").reduce((n, r) => n + r.credits, 0);
  const thisYear = scoped.filter((r) => r.earnedAt >= "2026-01-01").reduce((n, r) => n + r.credits, 0);
  const sources = [
    ...courses.filter((c) => c.creditType !== "none").map((c) => ({ kind: "course" as const, id: c.id, title: c.title, type: c.creditType, credits: c.credits, code: c.conferenceCode, status: c.status })),
    ...articles.filter((a) => a.creditType !== "none").map((a) => ({ kind: "article" as const, id: a.id, title: a.title, type: a.creditType, credits: a.credits, code: a.conferenceCode, status: a.status })),
  ].filter((x) => type === "all" || x.type === type);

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
        title="CPE / CME"
        subtitle="รายงานและจัดการหน่วยกิตการศึกษาต่อเนื่องของเภสัชกร"
        crumbs={[{ label: "CPE / CME" }]}
        actions={
          <>
            <button className={s.ghost} type="button" onClick={() => toast("ส่งออกรายงาน Excel (mockup)", "info")}><Download size={16} /> ส่งออกรายงาน</button>
            <button className={s.primary} type="button" onClick={submit}><Send size={16} /> ส่งรายงาน{selected.size ? ` (${selected.size})` : "ที่รอส่งทั้งหมด"}</button>
          </>
        }
      />

      <div style={{ marginBottom: "1rem" }}>
        <Segment value={type} onChange={setType} options={[{ id: "all", label: "ทั้งหมด" }, { id: "CPE", label: "CPE" }, { id: "CME", label: "CME" }]} />
      </div>

      <Stats>
        <StatCard icon={<Award size={22} />} label="หน่วยกิตออกเดือนนี้" value={num(thisMonth)} />
        <StatCard icon={<Award size={22} />} label="หน่วยกิตรวมปีนี้" value={num(thisYear)} />
        <StatCard icon={<Users size={22} />} label="เภสัชกรที่ได้รับ" value={new Set(scoped.map((r) => r.pharmacistId)).size} />
        <StatCard icon={<BookOpen size={22} />} label="คอร์ส/บทความที่มีหน่วยกิต" value={sources.length} />
        <StatCard icon={<Send size={22} />} label="รอส่งรายงาน" value={scoped.filter((r) => r.reportStatus === "pending").length} />
      </Stats>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: "records", label: "รายการหน่วยกิตที่ออก" }, { id: "sources", label: "คอร์ส / บทความที่ให้หน่วยกิต" }]} />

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
                  <th>วันที่</th><th>เภสัชกร</th><th>เลข ภ.</th><th>คอร์ส / บทความ</th><th>ประเภท</th><th className={s.center}>หน่วยกิต</th><th>Conference Code</th><th>ส่งรายงาน</th>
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
                      <td className={s.mono}>{r.conferenceCode}</td>
                      <td>{r.reportStatus === "submitted" ? <Badge tone="success">ส่งแล้ว</Badge> : <Badge tone="warning">รอส่ง</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "sources" && (
        <Card title="คอร์สและบทความที่ให้หน่วยกิต" sub="แก้ไขจำนวนหน่วยกิตและ Conference Code ได้ที่หน้าคอร์ส / บทความ">
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>ชื่อ</th><th>ประเภท</th><th>หน่วยกิต</th><th>Conference Code</th><th className={s.center}>ออกไปแล้ว</th><th></th></tr></thead>
              <tbody>
                {sources.map((x) => (
                  <tr key={x.id}>
                    <td>{x.title} <div className={s.tiny}>{x.kind === "course" ? "คอร์ส" : "บทความ"} · {x.status === "published" ? "เผยแพร่" : x.status === "draft" ? "ฉบับร่าง" : "เก็บถาวร"}</div></td>
                    <td><Badge tone={x.type === "CPE" ? "brand" : "info"}>{x.type}</Badge></td>
                    <td>{x.credits}</td>
                    <td className={s.mono}>{x.code || "—"}</td>
                    <td className={s.center}>{records.filter((r) => r.refId === x.id).length} คน</td>
                    <td className={s.right}><Link className={`${s.ghost} ${s.small}`} href={`${A}/${x.kind === "course" ? `courses/${x.id}/edit` : `articles/${x.id}`}`}>แก้ไข</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </Page>
  );
}
