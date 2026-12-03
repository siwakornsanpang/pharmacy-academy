"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeftRight, CalendarDays, Clock, Wallet } from "lucide-react";
import { Badge, Page, PageHeader, StatCard, Stats, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh, METHOD_LABEL } from "@/lib/format";

const A = "/backoffice/module/academy";
const TX = { SUCCESS: { label: "สำเร็จ", tone: "success" as const }, PENDING: { label: "รอดำเนินการ", tone: "warning" as const }, FAIL: { label: "ล้มเหลว", tone: "danger" as const } };

export default function TransactionsPage() {
  const [txs] = useStore("transactions");
  const [orders] = useStore("orders");
  const [pharmacists] = useStore("pharmacists");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return txs.filter((x) => {
      const o = orders.find((y) => y.id === x.orderId);
      return (!status || x.status === status) && (!method || x.method === method) && (!t || x.ref.toLowerCase().includes(t) || o?.orderNo.toLowerCase().includes(t));
    });
  }, [txs, orders, q, status, method]);

  const ok = txs.filter((t) => t.status === "SUCCESS");
  const sum = (from: string) => ok.filter((t) => t.createdAt >= from).reduce((n, t) => n + t.amount, 0);

  return (
    <Page wide>
      <PageHeader title="รายการธุรกรรม" subtitle="ธุรกรรมการชำระเงินจาก Payment Gateway และการโอน" crumbs={[{ label: "การเงิน" }, { label: "รายการธุรกรรม" }]} />
      <Stats>
        <StatCard icon={<Wallet size={22} />} label="รายได้วันนี้" value={baht(sum("2026-12-03"))} />
        <StatCard icon={<CalendarDays size={22} />} label="รายได้เดือนนี้" value={baht(sum("2026-12-01"))} />
        <StatCard icon={<ArrowLeftRight size={22} />} label="รายได้ปีนี้" value={baht(sum("2026-01-01"))} />
        <StatCard icon={<Clock size={22} />} label="รอดำเนินการ" value={txs.filter((t) => t.status === "PENDING").length} />
        <StatCard icon={<AlertTriangle size={22} />} label="ล้มเหลว" value={txs.filter((t) => t.status === "FAIL").length} />
      </Stats>
      <div className={s.toolbar}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเลขอ้างอิงหรือเลขคำสั่งซื้อ" />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">ทุกสถานะ</option>
          {Object.entries(TX).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="">ทุกช่องทาง</option>
          {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>เลขอ้างอิง</th><th>คำสั่งซื้อ</th><th>เภสัชกร</th><th>ช่องทาง</th><th>Gateway</th><th className={s.right}>จำนวนเงิน</th><th>วันที่</th><th>สถานะ</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className={s.empty}>ไม่พบรายการ</td></tr>}
            {rows.map((t) => {
              const o = orders.find((y) => y.id === t.orderId);
              const p = pharmacists.find((y) => y.id === o?.pharmacistId);
              return (
                <tr key={t.id}>
                  <td className={s.mono}>{t.ref}</td>
                  <td className={s.mono}><Link className={s.link} href={`${A}/payments/orders/${o?.id}`}>{o?.orderNo}</Link></td>
                  <td>{p?.name}</td>
                  <td>{METHOD_LABEL[t.method]}</td>
                  <td>{t.gateway}</td>
                  <td className={`${s.right} ${s.strong}`}>{baht(t.amount)}</td>
                  <td>{dateTh(t.createdAt, true)}</td>
                  <td><Badge tone={TX[t.status].tone}>{TX[t.status].label}</Badge></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
