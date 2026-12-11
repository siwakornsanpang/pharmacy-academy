"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, FileText, Image as ImageIcon, XCircle } from "lucide-react";
import { Badge, Card, Page, PageHeader, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh, METHOD_LABEL, ORDER_STATUS } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";
import { grantFromOrder } from "@/web/learner";

const A = "/backoffice/module/academy";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [orders, setOrders] = useStore("orders");
  const [transactions, setTransactions] = useStore("transactions");
  const [pharmacists] = useStore("pharmacists");
  const [refunds] = useStore("refundRequests");
  const o = orders.find((x) => x.id === id);
  if (!o) return <Page><PageHeader title="ไม่พบคำสั่งซื้อ" crumbs={[{ label: "คำสั่งซื้อ", href: `${A}/payments/orders` }]} /></Page>;
  const p = pharmacists.find((x) => x.id === o.pharmacistId);
  const txs = transactions.filter((t) => t.orderId === o.id);
  const refund = refunds.find((r) => r.orderId === o.id);
  const vat = Math.round((o.total * 7) / 107);

  const setStatus = async (status: "PAID" | "CANCELLED") => {
    const msg = status === "PAID" ? "ยืนยันการชำระเงิน? ผู้เรียนจะเข้าเรียนได้ทันที" : "ยกเลิกคำสั่งซื้อนี้?";
    if (!(await confirmDialog(msg, undefined, status === "CANCELLED"))) return;
    setOrders((l) => l.map((x) => (x.id === o.id ? { ...x, status, paidAt: status === "PAID" ? new Date().toISOString() : null } : x)));
    setTransactions((l) => l.map((t) => (t.orderId === o.id ? { ...t, status: status === "PAID" ? "SUCCESS" : "FAIL" } : t)));
    if (status === "PAID") grantFromOrder(o.id);
    toast(status === "PAID" ? "ยืนยันแล้ว — เปิดสิทธิ์เรียนให้ผู้ซื้อแล้ว" : "อัปเดตคำสั่งซื้อแล้ว");
  };

  return (
    <Page>
      <PageHeader
        title={`คำสั่งซื้อ ${o.orderNo}`}
        crumbs={[{ label: "การเงิน" }, { label: "คำสั่งซื้อ", href: `${A}/payments/orders` }, { label: o.orderNo }]}
        actions={
          <>
            {o.status === "PENDING" && <button className={s.primary} type="button" onClick={() => setStatus("PAID")}><CheckCircle2 size={16} /> ยืนยันการชำระเงิน</button>}
            {o.status === "PENDING" && <button className={s.danger} type="button" onClick={() => setStatus("CANCELLED")}><XCircle size={16} /> ยกเลิก</button>}
            {o.status === "PAID" && <button className={s.ghost} type="button" onClick={() => toast("ดาวน์โหลดใบเสร็จ / ใบกำกับภาษี (mockup)", "info")}><FileText size={16} /> ใบเสร็จ / ใบกำกับภาษี</button>}
          </>
        }
      />
      <div className={s.grid21}>
        <div>
          <Card title="รายการสินค้า">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead><tr><th>รายการ</th><th>ประเภท</th><th className={s.right}>ราคา</th></tr></thead>
                <tbody>
                  {o.items.map((i) => (
                    <tr key={i.refId}>
                      <td><Link className={s.link} href={`${A}/${i.kind === "course" ? "courses" : "articles"}/${i.refId}`}>{i.title}</Link></td>
                      <td><Badge tone={i.kind === "course" ? "brand" : "info"}>{i.kind === "course" ? "คอร์ส" : "บทความ"}</Badge></td>
                      <td className={s.right}>{baht(i.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className={s.kv} style={{ marginTop: 14, gridTemplateColumns: "1fr 140px", textAlign: "right" }}>
              <dt>ยอดรวม</dt><dd>{baht(o.subtotal)}</dd>
              <dt>ส่วนลด {o.couponCode && <span className={s.chip}>{o.couponCode}</span>}</dt><dd>{o.discount ? `-${baht(o.discount)}` : "—"}</dd>
              <dt>ภาษีมูลค่าเพิ่ม 7% (รวมในราคา)</dt><dd>{baht(vat)}</dd>
              <dt className={s.strong}>ยอดสุทธิ</dt><dd className={s.strong} style={{ fontSize: "1.2rem" }}>{baht(o.total)}</dd>
            </dl>
          </Card>
          <Card title="ประวัติธุรกรรม">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead><tr><th>เลขอ้างอิง</th><th>Gateway</th><th className={s.right}>จำนวน</th><th>วันที่</th><th>สถานะ</th></tr></thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id}>
                      <td className={s.mono}>{t.ref}</td>
                      <td>{t.gateway}</td>
                      <td className={s.right}>{baht(t.amount)}</td>
                      <td>{dateTh(t.createdAt, true)}</td>
                      <td><Badge tone={t.status === "SUCCESS" ? "success" : t.status === "PENDING" ? "warning" : "danger"}>{t.status === "SUCCESS" ? "สำเร็จ" : t.status === "PENDING" ? "รอดำเนินการ" : "ล้มเหลว"}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <div>
          <Card title="สถานะ">
            <div className={s.stack}>
              <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
              <dl className={s.kv} style={{ gridTemplateColumns: "110px 1fr" }}>
                <dt>สร้างเมื่อ</dt><dd>{dateTh(o.createdAt, true)}</dd>
                <dt>ชำระเมื่อ</dt><dd>{dateTh(o.paidAt, true)}</dd>
                <dt>ช่องทาง</dt><dd>{METHOD_LABEL[o.method]}</dd>
              </dl>
              {o.method === "bank_transfer" && (
                <div className={s.dropzone} onClick={() => toast("เปิดดูสลิป (mockup)", "info")}><ImageIcon size={22} /><div>ดูสลิปการโอน{o.slipName ? ` (${o.slipName})` : ""}</div></div>
              )}
              {o.taxInvoice && (
                <div className={s.notice}>
                  <b>ขอใบกำกับภาษี</b>
                  <br />
                  {o.taxInvoice.name} · เลขผู้เสียภาษี {o.taxInvoice.taxId}
                  {o.taxInvoice.address ? <><br />{o.taxInvoice.address}</> : null}
                </div>
              )}
              {refund && <Link className={s.link} href={`${A}/payments/refunds`}>มีคำขอคืนเงิน ({refund.status === "PENDING" ? "รอดำเนินการ" : refund.status === "APPROVED" ? "อนุมัติแล้ว" : "ปฏิเสธ"}) →</Link>}
            </div>
          </Card>
          <Card title="ผู้ซื้อ">
            <dl className={s.kv} style={{ gridTemplateColumns: "90px 1fr" }}>
              <dt>ชื่อ</dt><dd><Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link></dd>
              <dt>เลข ภ.</dt><dd className={s.mono}>{p?.license}</dd>
              <dt>อีเมล</dt><dd>{p?.email}</dd>
              <dt>โทร</dt><dd>{p?.phone}</dd>
            </dl>
          </Card>
        </div>
      </div>
    </Page>
  );
}
