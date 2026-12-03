"use client";

import Link from "next/link";
import { Pencil, Plus, TicketPercent, Trash2, Wallet, CheckCircle2, CalendarX } from "lucide-react";
import { Badge, Page, PageHeader, Progress, StatCard, Stats, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
const NOW = new Date().toISOString();

export default function CouponsPage() {
  const [coupons, setCoupons] = useStore("coupons");
  const [orders] = useStore("orders");
  const [categories] = useStore("categories");
  const [courses] = useStore("courses");
  const expired = (c: { endAt: string }) => c.endAt < NOW;

  const remove = async (id: string) => {
    if (await confirmDialog("ลบคูปองนี้?", undefined, true)) {
      setCoupons((l) => l.filter((x) => x.id !== id));
      toast("ลบคูปองแล้ว");
    }
  };

  return (
    <Page wide>
      <PageHeader
        title="คูปองส่วนลด"
        subtitle="สร้างและจัดการโค้ดส่วนลดสำหรับคอร์สและบทความ"
        crumbs={[{ label: "การเงิน" }, { label: "คูปองส่วนลด" }]}
        actions={<Link className={s.primary} href={`${A}/payments/coupons/new`}><Plus size={16} /> สร้างคูปองใหม่</Link>}
      />
      <Stats>
        <StatCard icon={<TicketPercent size={22} />} label="คูปองทั้งหมด" value={coupons.length} />
        <StatCard icon={<CheckCircle2 size={22} />} label="ใช้งานได้" value={coupons.filter((c) => c.active && !expired(c)).length} />
        <StatCard icon={<CalendarX size={22} />} label="หมดอายุ / ปิด" value={coupons.filter((c) => !c.active || expired(c)).length} />
        <StatCard icon={<Wallet size={22} />} label="ส่วนลดที่ให้ไปแล้ว" value={baht(orders.reduce((n, o) => n + o.discount, 0))} />
      </Stats>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>รหัส</th><th>ส่วนลด</th><th>ขอบเขต</th><th>การใช้งาน</th><th>ระยะเวลา</th><th>สถานะ</th><th></th></tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id}>
                <td><span className={`${s.mono} ${s.strong}`}>{c.code}</span><div className={s.tiny}>{c.name}</div></td>
                <td>{c.type === "PERCENT" ? `${c.value}%` : baht(c.value)}{c.minOrder > 0 && <div className={s.tiny}>ขั้นต่ำ {baht(c.minOrder)}</div>}</td>
                <td>
                  {c.scope === "all" && "ทุกรายการ"}
                  {c.scope === "courses" && c.courseIds.map((id) => courses.find((x) => x.id === id)?.title).join(", ")}
                  {c.scope === "categories" && c.categoryIds.map((id) => categories.find((x) => x.id === id)?.name).join(", ")}
                </td>
                <td style={{ minWidth: 150 }}>
                  <div className={s.tiny}>{c.used} / {c.usageLimit} ครั้ง</div>
                  <Progress value={(c.used / c.usageLimit) * 100} />
                </td>
                <td>{dateTh(c.startAt)} – {dateTh(c.endAt)}</td>
                <td>{expired(c) ? <Badge tone="muted">หมดอายุ</Badge> : c.active ? <Badge tone="success">ใช้งานได้</Badge> : <Badge tone="warning">ปิดใช้งาน</Badge>}</td>
                <td className={s.right}>
                  <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                    <Link className={s.iconBtn} href={`${A}/payments/coupons/${c.id}`} title="แก้ไข"><Pencil size={16} /></Link>
                    <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => remove(c.id)} title="ลบ"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
