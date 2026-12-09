"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Award, BookOpen, CheckCircle2, Wallet } from "lucide-react";
import { Badge, Card, Modal, Page, PageHeader, Progress, StatCard, Stats, Tabs, s } from "@/components/ui";
import { CertificatePreview, useCertData } from "@/components/certificate";
import type { Enrollment } from "@/lib/mock/types";
import { CYCLE_STATUS, cpeCycle } from "@/lib/rules";
import { useStore } from "@/lib/store";
import { baht, dateTh, GRANT_REASON_SHORT, METHOD_LABEL, ORDER_STATUS } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
type Tab = "learning" | "payments" | "certificates" | "credits";

export default function PharmacistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [pharmacists, setPharmacists] = useStore("pharmacists");
  const [enrollments] = useStore("enrollments");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const [orders] = useStore("orders");
  const [credits] = useStore("creditRecords");
  const [cpe] = useStore("cpeSettings");
  const [tab, setTab] = useState<Tab>("learning");
  const [viewingCert, setViewingCert] = useState<Enrollment | null>(null);
  const buildCert = useCertData();

  const p = pharmacists.find((x) => x.id === id);
  if (!p) return <Page><PageHeader title="ไม่พบเภสัชกร" crumbs={[{ label: "เภสัชกร", href: `${A}/pharmacists` }]} /></Page>;

  const mine = enrollments.filter((e) => e.pharmacistId === p.id);
  const myOrders = orders.filter((o) => o.pharmacistId === p.id);
  const myCredits = credits.filter((c) => c.pharmacistId === p.id);
  const refOf = (kind: string, refId: string) => (kind === "course" ? courses.find((c) => c.id === refId) : articles.find((a) => a.id === refId));
  const spent = myOrders.filter((o) => o.status === "PAID").reduce((a, o) => a + o.total, 0);
  const cy = cpeCycle(p, credits, cpe);

  const toggle = async () => {
    const next = p.status === "active" ? "inactive" : "active";
    if (!(await confirmDialog(next === "inactive" ? "ปิดการใช้งานบัญชีนี้?" : "เปิดการใช้งานบัญชีนี้?", undefined, next === "inactive"))) return;
    setPharmacists((list) => list.map((x) => (x.id === p.id ? { ...x, status: next } : x)));
    toast("อัปเดตสถานะแล้ว");
  };

  return (
    <Page>
      <PageHeader
        title={p.name}
        crumbs={[{ label: "เภสัชกร", href: `${A}/pharmacists` }, { label: p.name }]}
        actions={
          <button className={s.ghost} type="button" onClick={toggle}>
            {p.status === "active" ? "ปิดการใช้งานบัญชี" : "เปิดการใช้งานบัญชี"}
          </button>
        }
      />

      <Card>
        <div className={s.profileHero}>
          <div className={s.avatarLg}>{p.name.replace(/^ภ[กญ]\./, "").slice(0, 1)}</div>
          <div style={{ flex: 1 }}>
            <div className={s.row}>
              <span className={s.strong} style={{ fontSize: "1.15rem" }}>{p.name}</span>
              {p.status === "active" ? <Badge tone="success">ใช้งานอยู่</Badge> : <Badge tone="muted">ปิดการใช้งาน</Badge>}
            </div>
            <dl className={s.kv} style={{ marginTop: "0.6rem", gridTemplateColumns: "130px 1fr 130px 1fr" }}>
              <dt>เลขใบอนุญาต</dt><dd className={s.mono}>{p.license}</dd>
              <dt>อีเมล</dt><dd>{p.email}</dd>
              <dt>เบอร์โทร</dt><dd>{p.phone}</dd>
              <dt>สถานที่ทำงาน</dt><dd>{p.workplace}</dd>
              <dt>สมัครเมื่อ</dt><dd>{dateTh(p.joinedAt)}</dd>
              <dt>เข้าใช้ล่าสุด</dt><dd>{dateTh(p.lastLoginAt, true)}</dd>
            </dl>
          </div>
        </div>
      </Card>

      <Card
        title="รอบสะสมหน่วยกิต CPE"
        sub={`รอบ พ.ศ. ${cy.label} — เกณฑ์ ≥ ${cy.target} หน่วยกิตต่อรอบ และ ≥ ${cpe.minPerYear} หน่วยกิตทุกปี`}
        actions={<Badge tone={CYCLE_STATUS[cy.status].tone}>{CYCLE_STATUS[cy.status].label}</Badge>}
      >
        <div className={s.between} style={{ marginBottom: 6 }}>
          <span><span className={s.statValue}>{cy.earned}</span> <span className={s.muted}>/ {cy.target} หน่วยกิต</span></span>
          <span className={s.muted}>ขาดอีก <b>{cy.remaining}</b> หน่วยกิต · เหลือเวลา <b>{cy.monthsLeft}</b> เดือน</span>
        </div>
        <Progress value={cy.percent} />
        <div className={s.row} style={{ marginTop: 12 }}>
          {cy.years.map((y) => (
            <div key={y.year} className={s.questionCard} style={{ minWidth: 120, padding: "0.5rem 0.75rem" }}>
              <div className={s.tiny}>ปี {y.year + 543}{y.current ? " (ปีนี้)" : ""}</div>
              <div className={s.strong} style={{ color: y.ok ? "#2f7d5b" : cy.shortYears.includes(y.year) ? "#b91c1c" : "#a16207" }}>
                {y.earned} / {cpe.minPerYear} {y.ok ? "✓" : cy.shortYears.includes(y.year) ? "✗" : ""}
              </div>
            </div>
          ))}
        </div>
        <p className={s.tiny} style={{ marginBottom: 0 }}>นับเฉพาะหน่วยกิตจาก Pharmacy Academy — ยอดสะสมจริง (รวมผู้จัดอื่น) อยู่ในระบบของ ศศภ. ใช้เป็นข้อมูลประกอบ/เตือนเท่านั้น</p>
      </Card>

      <Stats>
        <StatCard icon={<BookOpen size={22} />} label="คอร์ส / บทความทั้งหมด" value={mine.length} />
        <StatCard icon={<CheckCircle2 size={22} />} label="เรียนจบแล้ว" value={mine.filter((e) => e.completed).length} hint={`กำลังเรียน ${mine.filter((e) => !e.completed).length}`} />
        <StatCard icon={<Wallet size={22} />} label="ยอดชำระรวม" value={baht(spent)} />
        <StatCard
          icon={<Award size={22} />}
          label="หน่วยกิตที่ได้รับ"
          value={`${myCredits.filter((c) => c.type === "CPE").reduce((a, c) => a + c.credits, 0)} CPE`}
        />
      </Stats>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "learning", label: `การเรียน (${mine.length})` },
          { id: "payments", label: `การชำระเงิน (${myOrders.length})` },
          { id: "certificates", label: `ใบรับรอง (${mine.filter((e) => e.certificateCode).length})` },
          { id: "credits", label: `CPE (${myCredits.length})` },
        ]}
      />

      {tab === "learning" && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>คอร์ส / บทความ</th><th>ประเภท</th><th>ความคืบหน้า</th><th>ลงทะเบียน</th><th>สถานะ</th></tr></thead>
            <tbody>
              {mine.length === 0 && <tr><td colSpan={5} className={s.empty}>ยังไม่มีการลงทะเบียน</td></tr>}
              {mine.map((e) => {
                const ref = refOf(e.kind, e.refId);
                return (
                  <tr key={e.id}>
                    <td><Link className={s.link} href={`${A}/${e.kind === "course" ? "courses" : "articles"}/${e.refId}`}>{ref?.title}</Link></td>
                    <td><Badge tone={e.kind === "course" ? "brand" : "info"}>{e.kind === "course" ? "คอร์ส" : "บทความ"}</Badge></td>
                    <td style={{ minWidth: 160 }}><div className={s.row}><Progress value={e.progress} /><span className={s.tiny}>{e.progress}%</span></div></td>
                    <td>{dateTh(e.enrolledAt)}</td>
                    <td>
                      {e.revokedAt ? <Badge tone="danger">ถอนสิทธิ์แล้ว</Badge> : e.completed ? <Badge tone="success">จบแล้ว {dateTh(e.completedAt)}</Badge> : <Badge tone="warning">กำลังเรียน</Badge>}
                      {e.source === "manual" && <div className={s.tiny}>เจ้าหน้าที่ให้สิทธิ์: {GRANT_REASON_SHORT[e.grantReason ?? "free"]}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "payments" && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>เลขคำสั่งซื้อ</th><th>รายการ</th><th>ช่องทาง</th><th className={s.right}>ยอดชำระ</th><th>วันที่</th><th>สถานะ</th></tr></thead>
            <tbody>
              {myOrders.length === 0 && <tr><td colSpan={6} className={s.empty}>ยังไม่มีคำสั่งซื้อ</td></tr>}
              {myOrders.map((o) => (
                <tr key={o.id}>
                  <td><Link className={`${s.link} ${s.mono}`} href={`${A}/payments/orders/${o.id}`}>{o.orderNo}</Link></td>
                  <td>{o.items.map((i) => i.title).join(", ")}</td>
                  <td>{METHOD_LABEL[o.method]}</td>
                  <td className={s.right}>{baht(o.total)}</td>
                  <td>{dateTh(o.createdAt)}</td>
                  <td><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "certificates" && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>เลขที่ใบรับรอง</th><th>คอร์ส / บทความ</th><th>ออกเมื่อ</th><th></th></tr></thead>
            <tbody>
              {mine.filter((e) => e.certificateCode).length === 0 && <tr><td colSpan={4} className={s.empty}>ยังไม่มีใบรับรอง</td></tr>}
              {mine.filter((e) => e.certificateCode).map((e) => (
                <tr key={e.id}>
                  <td className={s.mono}>{e.certificateCode}</td>
                  <td>{refOf(e.kind, e.refId)?.title}</td>
                  <td>{dateTh(e.completedAt)}</td>
                  <td className={s.right}><div className={s.actions} style={{ justifyContent: "flex-end" }}><button className={`${s.ghost} ${s.small}`} type="button" onClick={() => setViewingCert(e)}>ดูใบประกาศ</button><button className={`${s.ghost} ${s.small}`} type="button" onClick={() => toast("ดาวน์โหลดใบรับรอง (mockup)", "info")}>PDF</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "credits" && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>ประเภท</th><th>จาก</th><th className={s.center}>หน่วยกิต</th><th>รหัสกิจกรรม</th><th>ได้รับเมื่อ</th><th>ส่งสภาแล้ว</th></tr></thead>
            <tbody>
              {myCredits.length === 0 && <tr><td colSpan={6} className={s.empty}>ยังไม่มีหน่วยกิต</td></tr>}
              {myCredits.map((c) => (
                <tr key={c.id}>
                  <td><Badge tone={c.type === "CPE" ? "brand" : "info"}>{c.type}</Badge></td>
                  <td>{c.refTitle}</td>
                  <td className={s.center}>{c.credits}</td>
                  <td className={s.mono}>{c.activityCode || "—"}</td>
                  <td>{dateTh(c.earnedAt)}</td>
                  <td>{c.reportStatus === "submitted" ? <Badge tone="success">ส่งแล้ว</Badge> : <Badge tone="warning">รอส่ง</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {viewingCert && (() => {
        const { data, template } = buildCert(viewingCert);
        return (
          <Modal title={`ใบประกาศ ${viewingCert.certificateCode}`} onClose={() => setViewingCert(null)} wide>
            <div style={{ display: "flex", justifyContent: "center", background: "#f3f1e4", padding: 16, borderRadius: 10 }}>
              {template && <CertificatePreview t={template} data={data} width={820} />}
            </div>
          </Modal>
        );
      })()}
    </Page>
  );
}
