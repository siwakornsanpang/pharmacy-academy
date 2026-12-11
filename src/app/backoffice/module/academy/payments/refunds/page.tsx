"use client";

import Link from "next/link";
import { useState } from "react";
import type { RefundRequest } from "@/lib/mock/types";
import { Badge, Field, Modal, Page, PageHeader, Segment, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh } from "@/lib/format";
import { toast } from "@/lib/alert";
import { revokeForOrder } from "@/web/learner";

const A = "/backoffice/module/academy";
const RS = { PENDING: { label: "รอดำเนินการ", tone: "warning" as const }, APPROVED: { label: "อนุมัติแล้ว", tone: "success" as const }, REJECTED: { label: "ปฏิเสธแล้ว", tone: "danger" as const } };

export default function RefundsPage() {
  const [refunds, setRefunds] = useStore("refundRequests");
  const [orders, setOrders] = useStore("orders");
  const [pharmacists] = useStore("pharmacists");
  const [tab, setTab] = useState<"ALL" | RefundRequest["status"]>("PENDING");
  const [deciding, setDeciding] = useState<{ r: RefundRequest; action: "APPROVED" | "REJECTED" } | null>(null);
  const [note, setNote] = useState("");

  const rows = refunds.filter((r) => tab === "ALL" || r.status === tab);

  const decide = () => {
    if (!deciding) return;
    if (deciding.action === "REJECTED" && !note.trim()) return toast("กรุณาระบุเหตุผลที่ปฏิเสธ", "warning");
    const { r, action } = deciding;
    setRefunds((l) => l.map((x) => (x.id === r.id ? { ...x, status: action, decidedAt: new Date().toISOString(), note } : x)));
    if (action === "APPROVED") {
      setOrders((l) => l.map((o) => (o.id === r.orderId ? { ...o, status: "REFUNDED" } : o)));
      revokeForOrder(r.orderId);
    }
    toast(action === "APPROVED" ? "อนุมัติคืนเงินแล้ว — สิทธิ์เข้าเรียนถูกยกเลิก" : "ปฏิเสธคำขอแล้ว");
    setDeciding(null);
    setNote("");
  };

  return (
    <Page wide>
      <PageHeader title="คำขอคืนเงิน" subtitle="ตรวจสอบ อนุมัติ หรือปฏิเสธคำขอคืนเงินจากผู้เรียน" crumbs={[{ label: "การเงิน" }, { label: "คำขอคืนเงิน" }]} />
      <div style={{ marginBottom: "1rem" }}>
        <Segment
          value={tab}
          onChange={setTab}
          options={[
            { id: "PENDING", label: `รอดำเนินการ (${refunds.filter((r) => r.status === "PENDING").length})` },
            { id: "APPROVED", label: "อนุมัติแล้ว" },
            { id: "REJECTED", label: "ปฏิเสธแล้ว" },
            { id: "ALL", label: "ทั้งหมด" },
          ]}
        />
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>วันที่ขอ</th><th>เภสัชกร</th><th>คำสั่งซื้อ / รายการ</th><th className={s.right}>จำนวนเงิน</th><th>เหตุผล</th><th>สถานะ</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className={s.empty}>ไม่มีรายการ</td></tr>}
            {rows.map((r) => {
              const p = pharmacists.find((x) => x.id === r.pharmacistId);
              const o = orders.find((x) => x.id === r.orderId);
              return (
                <tr key={r.id}>
                  <td>{dateTh(r.requestedAt)}</td>
                  <td>{p?.name}<div className={`${s.tiny} ${s.mono}`}>{p?.license}</div></td>
                  <td><Link className={`${s.link} ${s.mono}`} href={`${A}/payments/orders/${o?.id}`}>{o?.orderNo}</Link><div className={s.tiny}>{r.itemTitle}</div></td>
                  <td className={`${s.right} ${s.strong}`}>{baht(r.amount)}</td>
                  <td>{r.reason}{r.note && <div className={s.tiny}>หมายเหตุ: {r.note}</div>}</td>
                  <td><Badge tone={RS[r.status].tone}>{RS[r.status].label}</Badge></td>
                  <td className={s.right}>
                    {r.status === "PENDING" && (
                      <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                        <button className={`${s.primary} ${s.small}`} type="button" onClick={() => setDeciding({ r, action: "APPROVED" })}>อนุมัติ</button>
                        <button className={`${s.danger} ${s.small}`} type="button" onClick={() => setDeciding({ r, action: "REJECTED" })}>ปฏิเสธ</button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {deciding && (
        <Modal
          title={deciding.action === "APPROVED" ? "อนุมัติคืนเงิน" : "ปฏิเสธคำขอคืนเงิน"}
          onClose={() => setDeciding(null)}
          footer={
            <>
              <button className={s.ghost} type="button" onClick={() => setDeciding(null)}>ยกเลิก</button>
              <button className={deciding.action === "APPROVED" ? s.primary : s.danger} type="button" onClick={decide}>{deciding.action === "APPROVED" ? "ยืนยันอนุมัติ" : "ยืนยันปฏิเสธ"}</button>
            </>
          }
        >
          <div className={s.stack}>
            <dl className={s.kv}>
              <dt>รายการ</dt><dd>{deciding.r.itemTitle}</dd>
              <dt>จำนวนเงิน</dt><dd className={s.strong}>{baht(deciding.r.amount)}</dd>
              <dt>เหตุผลผู้ขอ</dt><dd>{deciding.r.reason}</dd>
            </dl>
            {deciding.action === "APPROVED" && <div className={s.notice}>เมื่ออนุมัติ: คำสั่งซื้อเปลี่ยนเป็น “คืนเงินแล้ว” สิทธิ์เข้าเรียนถูกยกเลิก และคืนเงินผ่านช่องทางเดิม</div>}
            <Field label={deciding.action === "APPROVED" ? "หมายเหตุ (ถ้ามี)" : "เหตุผลที่ปฏิเสธ *"}>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
        </Modal>
      )}
    </Page>
  );
}
