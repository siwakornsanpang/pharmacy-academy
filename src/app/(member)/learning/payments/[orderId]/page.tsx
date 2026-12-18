"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ChevronLeft, CreditCard, FileCheck2, FileText, Printer, Receipt, RotateCcw, Upload, XCircle } from "lucide-react";
import f from "@/web/meeting/checkout-flow.module.css";
import s from "@/web/academy.module.css";
import { baht } from "@/web/academy-ui";
import { orderStatus } from "@/web/payment-ui";
import { cancelPendingOrder, refundEligibility, requestRefund } from "@/web/learner";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { dateTh, METHOD_LABEL } from "@/lib/format";
import { confirmDialog, toast } from "@/lib/alert";

/** รายละเอียดคำสั่งซื้อของผู้เรียน: สถานะ ใบเสร็จ ใบกำกับภาษี และขอคืนเงิน */
export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const router = useRouter();
  const { member } = useAuth();
  const [orders] = useStore("orders");
  const [refunds] = useStore("refundRequests");
  const [enrollments] = useStore("enrollments");
  const [reason, setReason] = useState("");
  const [showRefund, setShowRefund] = useState(false);

  const o = orders.find((x) => x.id === orderId && x.pharmacistId === member?.id);
  if (!member) return null;
  if (!o) {
    return (
      <main className={`${f.page} ${f.centered} ThaiFont`}>
        <div className={f.stateCard}>
          <span className={f.stateIcon}>!</span>
          <h1>ไม่พบคำสั่งซื้อ</h1>
          <p>คำสั่งซื้อนี้ไม่มีอยู่ หรือไม่ใช่ของบัญชีนี้</p>
          <button type="button" className={f.primaryButton} onClick={() => router.push("/learning/payments")}>กลับไปการชำระเงินของฉัน</button>
        </div>
      </main>
    );
  }

  const refund = refunds.filter((r) => r.orderId === o.id).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))[0];
  const st = orderStatus(o, refund);
  const item = o.items[0];
  const enrollment = enrollments.find((e) => e.pharmacistId === member.id && e.refId === item?.refId && !e.revokedAt);
  const eligible = refundEligibility(o);
  const hasReceipt = o.status === "PAID" || o.status === "REFUNDED";
  const vat = Math.round((o.total * 7) / 107);

  const cancel = async () => {
    if (!(await confirmDialog("ยกเลิกคำสั่งซื้อนี้?", "ใช้เมื่อโอนผิดหรือไม่ต้องการซื้อแล้ว — ถ้าโอนเงินไปแล้ว กรุณาติดต่อเจ้าหน้าที่", true))) return;
    cancelPendingOrder(o.id);
    toast("ยกเลิกคำสั่งซื้อแล้ว");
  };
  const submitRefund = async () => {
    if (!reason.trim()) return toast("กรุณาระบุเหตุผลที่ขอคืนเงิน", "warning");
    if (!(await confirmDialog("ส่งคำขอคืนเงิน?", `ยอด ${baht(o.total)} — เมื่ออนุมัติแล้วสิทธิ์เรียนคอร์สนี้จะถูกยกเลิก`))) return;
    requestRefund(o, reason.trim());
    setShowRefund(false);
    setReason("");
    toast("ส่งคำขอคืนเงินแล้ว เจ้าหน้าที่จะแจ้งผลทางอีเมล");
  };

  return (
    <main className={`${f.page} ThaiFont`}>
      <div className={f.shell}>
        <header className={f.flowHeader}>
          <button type="button" className={f.backLink} onClick={() => router.push("/learning/payments")}>
            <ChevronLeft size={19} />กลับไปการชำระเงินของฉัน
          </button>
          {hasReceipt && (
            <button type="button" className={f.secondaryButton} style={{ minHeight: 40 }} onClick={() => window.print()}>
              <Printer size={17} /> พิมพ์ใบเสร็จ
            </button>
          )}
        </header>

        <div className={f.checkoutGrid}>
          <div className={f.formColumn}>
            <section className={`${f.card} ${f.eventStrip}`}>
              <div className={f.eventIcon}><Receipt size={24} /></div>
              <div>
                <p className={f.eyebrow}>คำสั่งซื้อ</p>
                <h1>{o.orderNo}</h1>
                <div className={f.eventMeta}>
                  <span>สั่งซื้อ {dateTh(o.createdAt, true)}</span>
                  <span>{METHOD_LABEL[o.method]}</span>
                  <span className={`${s.badge} ${st.cls}`}>{st.label}</span>
                </div>
              </div>
            </section>

            {o.status === "PENDING" && (
              <section className={f.card}>
                <div className={f.sectionHeading}>
                  <div><p className={f.eyebrow}>สถานะ</p><h2>รอเจ้าหน้าที่ตรวจสอบการโอน</h2></div>
                  <span className={f.requiredBadge}>ภายใน 1 วันทำการ</span>
                </div>
                <p className={s.muted} style={{ marginTop: 0 }}>เมื่อเจ้าหน้าที่ยืนยันแล้ว ระบบจะเปิดสิทธิ์เรียนให้ทันทีและส่งใบเสร็จทางอีเมล</p>
                <div className={s.row}>
                  <span className={f.verified}><Upload size={14} /> สลิปที่แนบ: {o.slipName ?? "—"}</span>
                </div>
                <button type="button" className={f.cancelButton} style={{ width: "auto", padding: 0, marginTop: 16 }} onClick={cancel}>ยกเลิกคำสั่งซื้อนี้</button>
              </section>
            )}

            {o.status === "CANCELLED" && (
              <div className={f.paymentFailed}>
                <XCircle size={20} />
                <div><strong>คำสั่งซื้อนี้ถูกยกเลิก</strong><span>หากต้องการเรียน กรุณาสั่งซื้อใหม่จากหน้าคอร์ส</span></div>
              </div>
            )}

            {hasReceipt && (
              <section className={f.card}>
                <div className={f.sectionHeading}>
                  <div><p className={f.eyebrow}>เอกสาร</p><h2>ใบเสร็จรับเงิน</h2></div>
                  <FileCheck2 size={22} color="#737300" />
                </div>
                <div style={{ border: "1px dashed #d6dce1", borderRadius: 12, padding: "1.2rem 1.4rem", background: "#fcfcf8" }}>
                  <div className={s.between} style={{ alignItems: "flex-start", gap: 16 }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>สภาเภสัชกรรม</div>
                      <div className={s.tiny}>อาคารมหิตลาธิเบศร ชั้น 8 กระทรวงสาธารณสุข จ.นนทบุรี 11000</div>
                      <div className={s.tiny}>เลขประจำตัวผู้เสียภาษี 0-0000-00000-00-0 (ตัวอย่าง)</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className={s.tiny}>เลขที่ RC-{o.orderNo.slice(2)}</div>
                      <div className={s.tiny}>วันที่ {dateTh(o.paidAt ?? o.createdAt)}</div>
                    </div>
                  </div>
                  <div style={{ margin: "14px 0 6px" }} className={s.tiny}>ได้รับเงินจาก</div>
                  <div style={{ fontWeight: 600 }}>{member.name} <span className={s.tiny}>· {member.license}</span></div>
                  <div style={{ marginTop: 14 }}>
                    {o.items.map((i) => (
                      <div key={i.refId} className={s.sumRow}><span>{i.title}</span><span>{baht(i.price)}</span></div>
                    ))}
                    {o.discount > 0 && <div className={s.sumRow}><span>ส่วนลด ({o.couponCode})</span><span>-{baht(o.discount)}</span></div>}
                    <div className={s.sumRow}><span className={s.tiny}>มูลค่าก่อนภาษี / ภาษีมูลค่าเพิ่ม 7%</span><span className={s.tiny}>{baht(o.total - vat)} / {baht(vat)}</span></div>
                    <div className={`${s.sumRow} ${s.sumTotal}`}><span>รวมทั้งสิ้น</span><span>{baht(o.total)}</span></div>
                  </div>
                </div>
              </section>
            )}

            {o.taxInvoice && (
              <section className={`${f.card} ${f.invoiceReceipt}`}>
                <FileText size={24} />
                <div>
                  <h2>ใบกำกับภาษีเต็มรูปแบบ</h2>
                  <p>{o.taxInvoice.name} · {o.taxInvoice.taxId.replace(/^(\d{3})\d{6}/, "$1******")}</p>
                  {o.taxInvoice.address && <p className={s.tiny}>{o.taxInvoice.address}</p>}
                  <small>สถานะ: {hasReceipt ? "ออกเอกสารแล้ว ส่งทางอีเมล (จำลอง)" : "จะออกเมื่อชำระเงินสำเร็จ"}</small>
                </div>
              </section>
            )}

            {(o.status === "PAID" || refund) && (
              <section className={f.card}>
                <div className={f.sectionHeading}>
                  <div><p className={f.eyebrow}>นโยบายการคืนเงิน</p><h2>ขอคืนเงิน</h2></div>
                  <RotateCcw size={22} color="#737300" />
                </div>
                {refund ? (
                  <div className={refund.status === "REJECTED" ? f.paymentFailed : f.holdTimer} style={{ justifyContent: "flex-start", margin: 0 }}>
                    {refund.status === "REJECTED" ? <AlertTriangle size={20} /> : <RotateCcw size={20} />}
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <strong style={{ font: "600 15px var(--font-kanit)" }}>
                        {refund.status === "PENDING" ? "ส่งคำขอแล้ว รอเจ้าหน้าที่พิจารณา" : refund.status === "APPROVED" ? "อนุมัติคืนเงินแล้ว" : "คำขอคืนเงินไม่ได้รับอนุมัติ"}
                      </strong>
                      <span className={s.tiny}>ขอเมื่อ {dateTh(refund.requestedAt, true)} · เหตุผล: {refund.reason}</span>
                      {refund.note && <span className={s.tiny}>หมายเหตุจากเจ้าหน้าที่: {refund.note}</span>}
                    </div>
                  </div>
                ) : eligible.ok ? (
                  showRefund ? (
                    <>
                      <label className={f.field}>
                        <span>เหตุผลที่ขอคืนเงิน</span>
                        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="เช่น ลงทะเบียนผิดคอร์ส / ไม่สะดวกเรียนในช่วงนี้" />
                      </label>
                      <div className={s.row} style={{ marginTop: 12 }}>
                        <button type="button" className={f.primaryButton} style={{ width: "auto" }} onClick={submitRefund}>ส่งคำขอคืนเงิน</button>
                        <button type="button" className={f.secondaryButton} onClick={() => setShowRefund(false)}>ยกเลิก</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className={s.muted} style={{ marginTop: 0 }}>
                        ขอคืนเงินได้เมื่อเรียนไม่เกิน 50% (ตอนนี้ {enrollment?.progress ?? 0}%) — เมื่ออนุมัติ สิทธิ์เรียนคอร์สนี้จะถูกยกเลิก
                      </p>
                      <button type="button" className={f.secondaryButton} onClick={() => setShowRefund(true)}><RotateCcw size={17} /> ขอคืนเงิน</button>
                    </>
                  )
                ) : (
                  <p className={s.muted} style={{ margin: 0 }}>ขอคืนเงินไม่ได้: {eligible.reason}</p>
                )}
              </section>
            )}
          </div>

          <aside className={f.summaryCard}>
            <div className={f.summaryTop}>
              <span className={f.summaryIcon}><CreditCard size={20} /></span>
              <div><p className={f.eyebrow}>สรุปคำสั่งซื้อ</p><h2>รายการของคุณ</h2></div>
            </div>
            <div className={f.summaryItems}>
              {o.items.map((i) => (
                <div key={i.refId}><span><strong>{i.title}</strong><small>คอร์สเรียนออนไลน์</small></span><b>{baht(i.price)}</b></div>
              ))}
              {o.discount > 0 && (
                <div><span><strong>ส่วนลด</strong><small>คูปอง {o.couponCode}</small></span><b style={{ color: "#b42318" }}>-{baht(o.discount)}</b></div>
              )}
            </div>
            <div className={f.totalRow}><span>{hasReceipt ? "ยอดชำระ" : "ยอดที่ต้องชำระ"}</span><strong>{baht(o.total)}</strong></div>
            {item && o.status === "PAID" && enrollment && (
              <button type="button" className={f.primaryButton} onClick={() => router.push(enrollment.completed ? `/learning/${item.refId}` : `/learning/${item.refId}/learn`)}>
                {enrollment.completed ? "ดูคอร์ส / ใบประกาศ" : "ไปเรียนต่อ"}
              </button>
            )}
            {item && o.status !== "PAID" && (
              <button type="button" className={f.primaryButton} onClick={() => router.push(`/learning/${item.refId}`)}>ดูหน้าคอร์ส</button>
            )}
            <p className={f.secureNote}>ติดต่อเรื่องการชำระเงิน: 0 2591 9992 · pharthai@pharmacycouncil.org</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
