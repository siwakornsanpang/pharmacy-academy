"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Clock3, Receipt, RotateCcw, Wallet } from "lucide-react";
import s from "@/web/academy.module.css";
import sc from "@/web/learning/StatusCards.module.css";
import LearningBanner from "@/web/learning/LearningBanner";
import { baht } from "@/web/academy-ui";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { dateTh, METHOD_LABEL } from "@/lib/format";
import { orderStatus } from "@/web/payment-ui";
import type { Order } from "@/lib/mock/types";

type Tab = "all" | "paid" | "pending" | "closed";

export default function PaymentsPage() {
  const { member } = useAuth();
  const [orders] = useStore("orders");
  const [refunds] = useStore("refundRequests");
  const [tab, setTab] = useState<Tab>("all");
  if (!member) return null;

  const mine = orders.filter((o) => o.pharmacistId === member.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const refundOf = (o: Order) => refunds.filter((r) => r.orderId === o.id).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))[0];
  const year = new Date().getFullYear();
  const paidThisYear = mine.filter((o) => o.status === "PAID" && new Date(o.paidAt ?? o.createdAt).getFullYear() === year).reduce((n, o) => n + o.total, 0);
  const pending = mine.filter((o) => o.status === "PENDING");
  const openRefunds = mine.filter((o) => refundOf(o)?.status === "PENDING");
  const rows = mine.filter((o) =>
    tab === "all" ? true : tab === "paid" ? o.status === "PAID" : tab === "pending" ? o.status === "PENDING" : o.status === "REFUNDED" || o.status === "CANCELLED",
  );

  return (
    <div>
      <LearningBanner
        title="การชำระเงินของฉัน"
        subtitle="ประวัติการซื้อคอร์ส ใบเสร็จ ใบกำกับภาษี และคำขอคืนเงิน"
        image="/images/public/news/header page.png"
        backHref="/learning"
        backLabel="กลับสู่ Pharmacy Academy"
      />

      <section className={`${sc.memberSection} ThaiFont`}>
        <div className={sc.container}>
          <div className={sc.header}>
            <h2 className={sc.title}>สรุปการชำระเงิน</h2>
            <Link href="/learning/mine" className={sc.manageLink}>การเรียนของฉัน <ChevronRight size={16} /></Link>
          </div>
          <div className={sc.statusGrid}>
            {[
              { v: baht(paidThisYear), l: `ยอดชำระปี ${year + 543}`, m: `${mine.filter((o) => o.status === "PAID").length} คำสั่งซื้อที่ชำระแล้ว`, i: <Wallet size={22} color="white" /> },
              { v: String(pending.length), l: "รอตรวจสอบการโอน", m: "เจ้าหน้าที่ตรวจภายใน 1 วันทำการ", i: <Clock3 size={22} color="white" /> },
              { v: String(openRefunds.length), l: "คำขอคืนเงินที่รอพิจารณา", m: "ขอคืนได้เมื่อเรียนไม่เกิน 50%", i: <RotateCcw size={22} color="white" /> },
            ].map((x) => (
              <div key={x.l} className={sc.statusCard}>
                <img className={sc.oliveImage} alt="" src="/images/public/home-olive.png" />
                <div className={sc.cardContent}>
                  <h3 className={sc.mainValue}>{x.v}</h3>
                  <p className={sc.subLabel}>{x.l}</p>
                  <p className={sc.metaText}>{x.m}</p>
                </div>
                <div className={sc.checkCircle}>{x.i}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={s.section} style={{ paddingTop: "1rem" }}>
        <div className={s.container}>
          <div className={s.uTabs}>
            {([
              ["all", "ทั้งหมด", mine.length],
              ["paid", "ชำระแล้ว", mine.filter((o) => o.status === "PAID").length],
              ["pending", "รอตรวจสอบ", pending.length],
              ["closed", "คืนเงิน / ยกเลิก", mine.filter((o) => o.status === "REFUNDED" || o.status === "CANCELLED").length],
            ] as [Tab, string, number][]).map(([k, l, n]) => (
              <button key={k} type="button" className={`${s.uTab} ${tab === k ? s.uTabOn : ""}`} onClick={() => setTab(k)}>
                {l}<span className={s.uTabCount}>{n}</span>
              </button>
            ))}
          </div>

          <div className={s.stack}>
            {rows.length === 0 && (
              <div className={s.card} style={{ textAlign: "center", padding: "3rem" }}>
                <Receipt size={40} color="#cdcaa5" />
                <p className={s.muted}>ยังไม่มีรายการ</p>
                <Link href="/learning/courses" className={`${s.btn} ${s.btnPrimary}`}>เลือกคอร์สเรียน</Link>
              </div>
            )}
            {rows.map((o) => {
              const st = orderStatus(o, refundOf(o));
              return (
                <Link key={o.id} href={`/learning/payments/${o.id}`} className={`${s.card} ${s.between}`} style={{ flexWrap: "wrap", textDecoration: "none", color: "inherit" }}>
                  <div className={s.row} style={{ flexWrap: "nowrap" }}>
                    <span style={{ width: 44, height: 44, borderRadius: 12, background: "#f1f2e6", display: "grid", placeItems: "center", flex: "0 0 auto" }}>
                      <Receipt size={22} color="#737300" />
                    </span>
                    <div>
                      <div style={{ fontWeight: 600 }}>{o.items.map((i) => i.title).join(", ")}</div>
                      <div className={s.tiny}>
                        {o.orderNo} · {dateTh(o.createdAt, true)} · {METHOD_LABEL[o.method]}{o.couponCode ? ` · คูปอง ${o.couponCode}` : ""}{o.taxInvoice ? " · ขอใบกำกับภาษี" : ""}
                      </div>
                    </div>
                  </div>
                  <div className={s.row}>
                    <b style={{ fontSize: "1.05rem" }}>{baht(o.total)}</b>
                    <span className={`${s.badge} ${st.cls}`}>{st.label}</span>
                    <ChevronRight size={18} color="#9ca3af" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
