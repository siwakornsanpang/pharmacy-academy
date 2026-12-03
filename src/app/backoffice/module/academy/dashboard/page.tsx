"use client";

import Link from "next/link";
import { Award, BookOpen, ClipboardCheck, FileText, GraduationCap, RotateCcw, Undo2, Wallet, Clock } from "lucide-react";
import { Badge, BarChart, Card, Cover, Page, PageHeader, StatCard, Stats, s } from "@/components/ui";
import { useStore, resetMockData } from "@/lib/store";
import { baht, dateTh, num } from "@/lib/format";
import { weeklyRevenue } from "@/lib/mock/data";
import { confirmDialog, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";

export default function DashboardPage() {
  const [pharmacists] = useStore("pharmacists");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const [orders] = useStore("orders");
  const [credits] = useStore("creditRecords");
  const [enrollments] = useStore("enrollments");
  const [grading] = useStore("gradingAttempts");
  const [refunds] = useStore("refundRequests");

  const paid = orders.filter((o) => o.status === "PAID");
  const monthRevenue = paid.filter((o) => o.createdAt >= "2026-11-03").reduce((a, o) => a + o.total, 0);
  const cpe = credits.filter((c) => c.type === "CPE").reduce((a, c) => a + c.credits, 0);
  const cme = credits.filter((c) => c.type === "CME").reduce((a, c) => a + c.credits, 0);
  const recent = [...enrollments].sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt)).slice(0, 6);
  const top = [...courses].filter((c) => c.status === "published").sort((a, b) => b.enrollments - a.enrollments).slice(0, 5);
  const pendingGrading = grading.filter((g) => g.status === "pending").length;
  const pendingRefunds = refunds.filter((r) => r.status === "PENDING").length;
  const pendingOrders = orders.filter((o) => o.status === "PENDING").length;

  const onReset = async () => {
    if (await confirmDialog("รีเซ็ตข้อมูลตัวอย่าง?", "ข้อมูลที่สร้าง/แก้ไขใน mockup จะกลับเป็นค่าเริ่มต้น")) {
      resetMockData();
      toast("รีเซ็ตข้อมูลแล้ว");
    }
  };

  return (
    <Page>
      <PageHeader
        title="แดชบอร์ด"
        subtitle="ภาพรวมระบบเรียนออนไลน์ Pharmacy Academy"
        crumbs={[{ label: "แดชบอร์ด" }]}
        actions={
          <button className={s.ghost} onClick={onReset} type="button">
            <RotateCcw size={16} /> รีเซ็ตข้อมูลตัวอย่าง
          </button>
        }
      />

      <Stats>
        <StatCard icon={<GraduationCap size={22} />} label="เภสัชกรในระบบ" value={num(pharmacists.length)} trend={8} hint="จากเดือนก่อน" />
        <StatCard icon={<BookOpen size={22} />} label="คอร์สที่เผยแพร่" value={num(courses.filter((c) => c.status === "published").length)} hint={`ทั้งหมด ${courses.length} คอร์ส`} />
        <StatCard icon={<FileText size={22} />} label="บทความที่เผยแพร่" value={num(articles.filter((a) => a.status === "published").length)} hint={`ทั้งหมด ${articles.length} บทความ`} />
        <StatCard icon={<Wallet size={22} />} label="รายได้ 30 วันล่าสุด" value={baht(monthRevenue)} trend={12} hint="จากเดือนก่อน" />
        <StatCard icon={<Award size={22} />} label="หน่วยกิตที่ออก" value={`${num(cpe)} CPE`} hint={`${num(cme)} CME`} />
      </Stats>

      <div className={s.grid3} style={{ marginBottom: "1.1rem" }}>
        <TodoCard href={`${A}/grading`} icon={<ClipboardCheck size={20} />} label="ข้อสอบรอตรวจ" count={pendingGrading} />
        <TodoCard href={`${A}/payments/refunds`} icon={<Undo2 size={20} />} label="คำขอคืนเงินรอดำเนินการ" count={pendingRefunds} />
        <TodoCard href={`${A}/payments/orders`} icon={<Clock size={20} />} label="คำสั่งซื้อรอชำระ" count={pendingOrders} />
      </div>

      <div className={s.grid21}>
        <Card title="รายได้ 7 วันล่าสุด" sub="ยอดชำระสำเร็จรายวัน">
          <BarChart data={weeklyRevenue} format={(n) => `${(n / 1000).toFixed(1)}k`} />
        </Card>
        <Card title="สถานะระบบ">
          <div className={s.stack}>
            {[
              ["API", "ปกติ"],
              ["ฐานข้อมูล", "ปกติ"],
              ["Vimeo (วิดีโอ)", "ปกติ"],
              ["Payment Gateway", "ปกติ"],
            ].map(([k, v]) => (
              <div key={k} className={s.between}>
                <span>{k}</span>
                <Badge tone="success">● {v}</Badge>
              </div>
            ))}
            <p className={s.tiny}>* Mockup — ระบบจริงดึงสถานะจาก health check</p>
          </div>
        </Card>
      </div>

      <div className={s.grid2}>
        <Card title="การลงทะเบียนล่าสุด" actions={<Link className={s.link} href={`${A}/pharmacists`}>ดูเภสัชกรทั้งหมด</Link>}>
          {recent.map((e) => {
            const p = pharmacists.find((x) => x.id === e.pharmacistId);
            const ref = e.kind === "course" ? courses.find((c) => c.id === e.refId) : articles.find((a) => a.id === e.refId);
            return (
              <div key={e.id} className={s.listItem}>
                <div style={{ flex: 1 }}>
                  <Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link>
                  <div className={s.tiny}>{ref?.title}</div>
                </div>
                <Badge tone={e.kind === "course" ? "brand" : "info"}>{e.kind === "course" ? "คอร์ส" : "บทความ"}</Badge>
                <span className={s.tiny}>{dateTh(e.enrolledAt)}</span>
              </div>
            );
          })}
        </Card>
        <Card title="คอร์สยอดนิยม" actions={<Link className={s.link} href={`${A}/courses`}>ดูคอร์สทั้งหมด</Link>}>
          {top.map((c, i) => (
            <div key={c.id} className={s.listItem}>
              <span className={s.strong} style={{ width: 20 }}>{i + 1}</span>
              <Cover color={c.cover} label={c.title} />
              <div style={{ flex: 1 }}>
                <Link className={s.link} href={`${A}/courses/${c.id}`}>{c.title}</Link>
                <div className={s.tiny}>{num(c.enrollments)} ผู้เรียน · {baht(c.revenue)}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}

function TodoCard({ href, icon, label, count }: { href: string; icon: React.ReactNode; label: string; count: number }) {
  return (
    <Link href={href} className={s.card} style={{ display: "flex", alignItems: "center", gap: "0.8rem", textDecoration: "none", marginBottom: 0 }}>
      <div className={s.statIcon}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div className={s.muted}>{label}</div>
        <div className={s.statValue}>{count}</div>
      </div>
      <span className={s.link}>จัดการ →</span>
    </Link>
  );
}
