"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle2, Clock, Download, Receipt, Wallet, XCircle } from "lucide-react";
import { Badge, Page, PageHeader, StatCard, Stats, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh, METHOD_LABEL, ORDER_STATUS } from "@/lib/format";
import { toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
const PAGE = 15;

export default function OrdersPage() {
  const [orders] = useStore("orders");
  const [pharmacists] = useStore("pharmacists");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return orders.filter((o) => {
      const p = pharmacists.find((x) => x.id === o.pharmacistId);
      return (
        (!status || o.status === status) &&
        (!method || o.method === method) &&
        (!t || o.orderNo.toLowerCase().includes(t) || p?.name.toLowerCase().includes(t) || p?.license.toLowerCase().includes(t) || o.items.some((i) => i.title.toLowerCase().includes(t)))
      );
    });
  }, [orders, pharmacists, q, status, method]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const view = rows.slice((page - 1) * PAGE, page * PAGE);
  const today = orders.filter((o) => o.createdAt.slice(0, 10) === "2026-12-03");

  return (
    <Page wide>
      <PageHeader
        title="คำสั่งซื้อ"
        subtitle="คำสั่งซื้อคอร์สและบทความของเภสัชกร"
        crumbs={[{ label: "การเงิน" }, { label: "คำสั่งซื้อ" }]}
        actions={<button className={s.ghost} type="button" onClick={() => toast("ส่งออก CSV (mockup)", "info")}><Download size={16} /> ส่งออก CSV</button>}
      />
      <Stats>
        <StatCard icon={<Receipt size={22} />} label="คำสั่งซื้อทั้งหมด" value={orders.length} />
        <StatCard icon={<Clock size={22} />} label="รอชำระ" value={orders.filter((o) => o.status === "PENDING").length} />
        <StatCard icon={<CheckCircle2 size={22} />} label="ชำระแล้ว" value={orders.filter((o) => o.status === "PAID").length} />
        <StatCard icon={<XCircle size={22} />} label="ยกเลิก / คืนเงิน" value={orders.filter((o) => o.status === "CANCELLED" || o.status === "REFUNDED").length} />
        <StatCard icon={<Wallet size={22} />} label="ยอดขายวันนี้" value={baht(today.filter((o) => o.status === "PAID").reduce((n, o) => n + o.total, 0))} hint={`${today.length} คำสั่งซื้อ`} />
      </Stats>
      <div className={s.toolbar}>
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="ค้นหาเลขคำสั่งซื้อ, ชื่อ, เลข ภ., คอร์ส" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">ทุกสถานะ</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }}>
          <option value="">ทุกช่องทาง</option>
          {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>เลขคำสั่งซื้อ</th><th>เภสัชกร</th><th>รายการ</th><th>ช่องทาง</th><th className={s.right}>ส่วนลด</th><th className={s.right}>ยอดสุทธิ</th><th>วันที่</th><th>สถานะ</th><th></th></tr></thead>
          <tbody>
            {view.length === 0 && <tr><td colSpan={9} className={s.empty}>ไม่พบรายการ</td></tr>}
            {view.map((o) => {
              const p = pharmacists.find((x) => x.id === o.pharmacistId);
              return (
                <tr key={o.id}>
                  <td className={s.mono}><Link className={s.link} href={`${A}/payments/orders/${o.id}`}>{o.orderNo}</Link></td>
                  <td>{p?.name}<div className={`${s.tiny} ${s.mono}`}>{p?.license}</div></td>
                  <td>{o.items.map((i) => i.title).join(", ")}</td>
                  <td>{METHOD_LABEL[o.method]}</td>
                  <td className={s.right}>{o.discount ? `-${baht(o.discount)}` : "—"}</td>
                  <td className={`${s.right} ${s.strong}`}>{baht(o.total)}</td>
                  <td>{dateTh(o.createdAt, true)}</td>
                  <td><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></td>
                  <td className={s.right}><Link className={`${s.ghost} ${s.small}`} href={`${A}/payments/orders/${o.id}`}>ดู</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={s.pager}>
        <span>แสดง {rows.length ? (page - 1) * PAGE + 1 : 0}–{Math.min(page * PAGE, rows.length)} จาก {rows.length}</span>
        <div className={s.actions}>
          <button className={s.ghost} type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>ก่อนหน้า</button>
          <button className={s.ghost} type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>ถัดไป</button>
        </div>
      </div>
    </Page>
  );
}
