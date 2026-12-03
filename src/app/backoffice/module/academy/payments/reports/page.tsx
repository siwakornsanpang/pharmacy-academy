"use client";

import { useState } from "react";
import { CalendarDays, Download, TrendingUp, Users, Wallet } from "lucide-react";
import { BarChart, Card, Page, PageHeader, Progress, StatCard, Stats, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, num } from "@/lib/format";
import { monthlyRevenue } from "@/lib/mock/data";
import { toast } from "@/lib/alert";

export default function ReportsPage() {
  const [year, setYear] = useState("2026");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const [categories] = useStore("categories");
  const [orders] = useStore("orders");

  const yearTotal = monthlyRevenue.reduce((n, m) => n + m.amount, 0);
  const byCategory = categories
    .map((c) => ({
      name: c.name,
      color: c.color,
      amount: courses.filter((x) => x.categoryId === c.id).reduce((n, x) => n + x.revenue, 0) + articles.filter((x) => x.categoryId === c.id).reduce((n, x) => n + x.price * x.testTakers, 0),
    }))
    .sort((a, b) => b.amount - a.amount);
  const catTotal = byCategory.reduce((n, c) => n + c.amount, 0) || 1;
  const top = [...courses].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const paidCourses = courses.filter((c) => c.price > 0 && c.enrollments > 0);

  return (
    <Page wide>
      <PageHeader
        title="รายงานการเงิน"
        subtitle="ภาพรวมรายได้จากคอร์สและบทความ"
        crumbs={[{ label: "การเงิน" }, { label: "รายงานการเงิน" }]}
        actions={
          <>
            <select className={s.input} style={{ width: 120 }} value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="2026">ปี 2026</option>
              <option value="2025">ปี 2025</option>
            </select>
            <button className={s.ghost} type="button" onClick={() => toast("ส่งออกรายงาน Excel (mockup)", "info")}><Download size={16} /> ส่งออกรายงาน</button>
          </>
        }
      />
      <Stats>
        <StatCard icon={<Wallet size={22} />} label="รายได้รวมปีนี้" value={baht(yearTotal)} trend={18} hint="เทียบปีก่อน" />
        <StatCard icon={<CalendarDays size={22} />} label="รายได้เดือนนี้" value={baht(monthlyRevenue[11].amount)} hint="ถึงวันที่ 3 ธ.ค." />
        <StatCard icon={<TrendingUp size={22} />} label="รายได้เฉลี่ย / คอร์ส" value={baht(paidCourses.reduce((n, c) => n + c.revenue, 0) / Math.max(1, paidCourses.length))} />
        <StatCard icon={<Users size={22} />} label="ผู้ซื้อทั้งหมด" value={num(new Set(orders.filter((o) => o.status === "PAID").map((o) => o.pharmacistId)).size)} />
      </Stats>
      <Card title={`รายได้รายเดือน ปี ${year}`}>
        <BarChart data={monthlyRevenue} format={(n) => `${Math.round(n / 1000)}k`} />
      </Card>
      <div className={s.grid2}>
        <Card title="รายได้ตามหมวดหมู่">
          <div className={s.stack}>
            {byCategory.map((c) => (
              <div key={c.name}>
                <div className={s.between}><span>{c.name}</span><span className={s.strong}>{baht(c.amount)} <span className={s.tiny}>({Math.round((c.amount / catTotal) * 100)}%)</span></span></div>
                <Progress value={(c.amount / catTotal) * 100} />
              </div>
            ))}
          </div>
        </Card>
        <Card title="คอร์สที่ทำรายได้สูงสุด">
          {top.map((c, i) => (
            <div key={c.id} className={s.listItem}>
              <span className={s.strong} style={{ width: 20 }}>{i + 1}</span>
              <div style={{ flex: 1 }}>{c.title}<div className={s.tiny}>{num(c.enrollments)} ผู้เรียน × {baht(c.price)}</div></div>
              <span className={s.strong}>{baht(c.revenue)}</span>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}
