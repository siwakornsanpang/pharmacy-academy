"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, ClipboardCheck, Clock } from "lucide-react";
import { Badge, Page, PageHeader, StatCard, Stats, Segment, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { dateTh } from "@/lib/format";

const A = "/backoffice/module/academy";

export default function GradingPage() {
  const [attempts] = useStore("gradingAttempts");
  const [pharmacists] = useStore("pharmacists");
  const [tab, setTab] = useState<"pending" | "graded">("pending");
  const rows = attempts.filter((a) => a.status === tab).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

  return (
    <Page>
      <PageHeader title="ตรวจข้อสอบ" subtitle="ข้อสอบที่มีคำถามแบบเขียนตอบ — รอเจ้าหน้าที่ให้คะแนน" crumbs={[{ label: "คอร์สเรียน" }, { label: "ตรวจข้อสอบ" }]} />
      <Stats>
        <StatCard icon={<Clock size={22} />} label="รอตรวจ" value={attempts.filter((a) => a.status === "pending").length} />
        <StatCard icon={<CheckCircle2 size={22} />} label="ตรวจแล้ว" value={attempts.filter((a) => a.status === "graded").length} />
        <StatCard icon={<ClipboardCheck size={22} />} label="ข้อเขียนที่รอให้คะแนน" value={attempts.filter((a) => a.status === "pending").reduce((n, a) => n + a.answers.filter((x) => x.type === "FREE_TEXT").length, 0)} />
      </Stats>
      <div style={{ marginBottom: "1rem" }}>
        <Segment value={tab} onChange={setTab} options={[{ id: "pending", label: "รอตรวจ" }, { id: "graded", label: "ตรวจแล้ว" }]} />
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>ผู้สอบ</th><th>แบบทดสอบ</th><th>ที่มา</th><th className={s.center}>ข้อเขียน</th><th>ส่งเมื่อ</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className={s.empty}>ไม่มีรายการ</td></tr>}
            {rows.map((a) => {
              const p = pharmacists.find((x) => x.id === a.pharmacistId);
              return (
                <tr key={a.id}>
                  <td>
                    <div className={s.strong}>{p?.name}</div>
                    <div className={`${s.tiny} ${s.mono}`}>{p?.license}</div>
                  </td>
                  <td>{a.title}</td>
                  <td><Badge tone={a.source === "course" ? "brand" : "info"}>{a.source === "course" ? "คอร์ส" : "บทความ"}</Badge></td>
                  <td className={s.center}>{a.answers.filter((x) => x.type === "FREE_TEXT").length}</td>
                  <td>{dateTh(a.submittedAt, true)}</td>
                  <td className={s.right}>
                    <Link className={`${tab === "pending" ? s.primary : s.ghost} ${s.small}`} href={`${A}/grading/${a.id}`}>{tab === "pending" ? "ตรวจข้อสอบ" : "ดูผล"}</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
