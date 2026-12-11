"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { Building2, CheckCircle2, CreditCard, Loader2, QrCode, ShieldCheck, TicketPercent, Upload } from "lucide-react";
import s from "@/web/academy.module.css";
import { AcademySubnav, baht } from "@/web/academy-ui";
import { coverSvg } from "@/web/academy";
import { activeEnrollment, checkout, pendingOrder, validateCoupon } from "@/web/learner";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { FakeQr } from "@/components/certificate";
import type { Coupon, Order, PayMethod } from "@/lib/mock/types";

const METHODS: { id: PayMethod; label: string; sub: string; icon: React.ReactNode }[] = [
  { id: "promptpay", label: "PromptPay (QR)", sub: "สแกนจ่ายผ่านแอปธนาคาร ได้สิทธิ์เรียนทันที", icon: <QrCode size={22} /> },
  { id: "credit_card", label: "บัตรเครดิต / เดบิต", sub: "Visa, Mastercard, JCB ได้สิทธิ์เรียนทันที", icon: <CreditCard size={22} /> },
  { id: "bank_transfer", label: "โอนเงินผ่านธนาคาร", sub: "แนบสลิป เจ้าหน้าที่ตรวจสอบภายใน 1 วันทำการ", icon: <Building2 size={22} /> },
];

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [enrollments] = useStore("enrollments");
  const [orders] = useStore("orders");
  const [method, setMethod] = useState<PayMethod>("promptpay");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ coupon: Coupon; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [wantTax, setWantTax] = useState(false);
  const [tax, setTax] = useState({ name: "", taxId: "", address: "" });
  const [slip, setSlip] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const c = courses.find((x) => x.id === id && x.status === "published");
  if (!c || !member) return null;

  const enrolled = activeEnrollment(enrollments, member.id, c.id);
  const pending = pendingOrder(orders, member.id, c.id);
  const total = Math.max(0, c.price - (applied?.discount ?? 0));

  if (done) {
    const paid = done.status === "PAID";
    return (
      <div>
        <AcademySubnav />
        <div className={s.container} style={{ maxWidth: 720, padding: "3rem 1.5rem" }}>
          <div className={s.card} style={{ textAlign: "center", padding: "2.5rem" }}>
            <CheckCircle2 size={56} color={paid ? "#1f7a45" : "#a16207"} />
            <h1 className={s.h1} style={{ marginTop: 12 }}>{paid ? "ชำระเงินสำเร็จ" : "ส่งหลักฐานการโอนแล้ว"}</h1>
            <p className={s.muted}>{paid ? "เริ่มเรียนได้ทันที ใบเสร็จส่งไปที่อีเมลของคุณแล้ว (จำลอง)" : "เจ้าหน้าที่จะตรวจสอบสลิปและเปิดสิทธิ์เรียนภายใน 1 วันทำการ"}</p>
            <div className={`${s.card} ${s.cardSand}`} style={{ textAlign: "left", margin: "1.5rem 0" }}>
              <div className={s.sumRow}><span>เลขที่คำสั่งซื้อ</span><b>{done.orderNo}</b></div>
              <div className={s.sumRow}><span>คอร์ส</span><span>{c.title}</span></div>
              {done.discount > 0 && <div className={s.sumRow}><span>ส่วนลด ({done.couponCode})</span><span>-{baht(done.discount)}</span></div>}
              <div className={s.sumRow}><span>ยอดชำระ</span><b>{baht(done.total)}</b></div>
              <div className={s.sumRow}><span>สถานะ</span><span className={`${s.badge} ${paid ? s.badgeGreen : s.badgeAmber}`}>{paid ? "ชำระแล้ว" : "รอตรวจสอบ"}</span></div>
              {done.taxInvoice && <div className={s.sumRow}><span>ใบกำกับภาษี</span><span>{done.taxInvoice.name}</span></div>}
            </div>
            <div className={s.row} style={{ justifyContent: "center" }}>
              {paid ? (
                <Link href={`/learning/${c.id}/learn`} className={`${s.btn} ${s.btnPrimary}`}>เริ่มเรียน</Link>
              ) : (
                <Link href="/learning/mine?tab=orders" className={`${s.btn} ${s.btnPrimary}`}>ดูคำสั่งซื้อของฉัน</Link>
              )}
              <Link href="/learning" className={`${s.btn} ${s.btnGhost}`}>กลับหน้า Academy</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (enrolled || pending || c.price === 0) {
    return (
      <div className={s.container} style={{ padding: "3rem 1.5rem" }}>
        <p className={s.muted}>{enrolled ? "คุณมีสิทธิ์เรียนคอร์สนี้แล้ว" : pending ? `มีคำสั่งซื้อ ${pending.orderNo} รอตรวจสอบอยู่` : "คอร์สนี้เรียนฟรี ไม่ต้องชำระเงิน"}</p>
        <Link href={`/learning/${c.id}`} className={`${s.btn} ${s.btnPrimary}`}>กลับไปหน้าคอร์ส</Link>
      </div>
    );
  }

  const apply = () => {
    const r = validateCoupon(code, c);
    if (r.ok) {
      setApplied({ coupon: r.coupon, discount: r.discount });
      setCouponMsg(`ใช้คูปอง ${r.coupon.code} ลด ${baht(r.discount)}`);
    } else {
      setApplied(null);
      setCouponMsg(r.message);
    }
  };

  const pay = () => {
    setError("");
    if (!agree) return setError("กรุณายอมรับเงื่อนไขการซื้อและการคืนเงิน");
    if (wantTax && (!tax.name.trim() || !/^\d{13}$/.test(tax.taxId.trim()))) return setError("กรุณากรอกชื่อและเลขประจำตัวผู้เสียภาษี 13 หลัก");
    if (method === "bank_transfer" && !slip) return setError("กรุณาแนบสลิปการโอนเงิน");
    setBusy(true);
    setTimeout(() => {
      const order = checkout(member, c, {
        method,
        coupon: applied?.coupon ?? null,
        discount: applied?.discount ?? 0,
        taxInvoice: wantTax ? tax : null,
        slipName: slip,
      });
      setBusy(false);
      setDone(order);
    }, 1200);
  };

  return (
    <div>
      <AcademySubnav />
      <section className={s.section}>
        <div className={s.container}>
          <div className={s.crumbs}>
            <Link href="/learning">Academy</Link> / <Link href={`/learning/${c.id}`}>{c.title}</Link> / <span>ชำระเงิน</span>
          </div>
          <h1 className={s.h1} style={{ marginBottom: "1.5rem" }}>ชำระเงิน</h1>
          <div className={s.grid21}>
            <div className={s.stack} style={{ gap: "1.4rem" }}>
              <div className={s.card}>
                <h2 className={s.h3}>1. ข้อมูลผู้ซื้อ</h2>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem" }}>
                  <label className={s.label}>ชื่อ-นามสกุล<input className={s.input} value={member.name} readOnly /></label>
                  <label className={s.label}>เลขที่ใบอนุญาต<input className={s.input} value={member.license} readOnly /></label>
                  <label className={s.label}>อีเมล (รับใบเสร็จ)<input className={s.input} value={member.email} readOnly /></label>
                  <label className={s.label}>โทรศัพท์<input className={s.input} value={member.phone} readOnly /></label>
                </div>
                <label className={s.row} style={{ marginTop: "1rem", cursor: "pointer" }}>
                  <input type="checkbox" checked={wantTax} onChange={(e) => setWantTax(e.target.checked)} style={{ accentColor: "#737300", width: 18, height: 18 }} />
                  ต้องการใบกำกับภาษีเต็มรูปแบบ
                </label>
                {wantTax && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem", marginTop: "0.8rem" }}>
                    <label className={s.label}>ชื่อ / นิติบุคคล<input className={s.input} value={tax.name} onChange={(e) => setTax({ ...tax, name: e.target.value })} placeholder="เช่น ร้านยาเภสัชชุมชน" /></label>
                    <label className={s.label}>เลขประจำตัวผู้เสียภาษี (13 หลัก)<input className={s.input} value={tax.taxId} onChange={(e) => setTax({ ...tax, taxId: e.target.value.replace(/\D/g, "").slice(0, 13) })} /></label>
                    <label className={s.label} style={{ gridColumn: "1 / -1" }}>ที่อยู่<input className={s.input} value={tax.address} onChange={(e) => setTax({ ...tax, address: e.target.value })} /></label>
                  </div>
                )}
              </div>

              <div className={s.card}>
                <h2 className={s.h3}>2. วิธีชำระเงิน</h2>
                <div className={s.methods}>
                  {METHODS.map((m) => (
                    <button key={m.id} type="button" className={`${s.method} ${method === m.id ? s.methodOn : ""}`} onClick={() => setMethod(m.id)}>
                      <span style={{ color: "#737300" }}>{m.icon}</span>
                      <span style={{ flex: 1 }}>
                        <b>{m.label}</b>
                        <div className={s.tiny}>{m.sub}</div>
                      </span>
                      <input type="radio" readOnly checked={method === m.id} style={{ accentColor: "#737300" }} />
                    </button>
                  ))}
                </div>

                <div style={{ marginTop: "1.2rem" }}>
                  {method === "promptpay" && (
                    <div className={`${s.card} ${s.cardSand}`} style={{ textAlign: "center" }}>
                      <div className={s.qr}><FakeQr value={`promptpay-${c.id}-${total}`} size={170} /></div>
                      <p style={{ margin: "0.8rem 0 0" }}>สแกนเพื่อชำระ <b>{baht(total)}</b></p>
                      <p className={s.tiny}>Mockup — กด “ชำระเงิน” ด้านขวาเพื่อจำลองว่าสแกนจ่ายแล้ว</p>
                    </div>
                  )}
                  {method === "credit_card" && (
                    <div className={s.notice}>ระบบจริงจะเปิดหน้าชำระเงินของ Payment Gateway (เช่น 2C2P) เพื่อกรอกข้อมูลบัตรอย่างปลอดภัย — Mockup นี้ไม่มีช่องกรอกเลขบัตร</div>
                  )}
                  {method === "bank_transfer" && (
                    <div className={s.stack}>
                      <div className={`${s.card} ${s.cardSand}`}>
                        <div className={s.sumRow}><span>ธนาคาร</span><b>ธนาคารตัวอย่าง จำกัด</b></div>
                        <div className={s.sumRow}><span>ชื่อบัญชี</span><b>สภาเภสัชกรรม (ตัวอย่าง)</b></div>
                        <div className={s.sumRow}><span>เลขที่บัญชี</span><b>000-0-00000-0</b></div>
                        <div className={s.sumRow}><span>ยอดโอน</span><b>{baht(total)}</b></div>
                      </div>
                      <label className={s.method} style={{ justifyContent: "center", borderStyle: "dashed" }}>
                        <input type="file" accept="image/*,.pdf" hidden onChange={(e) => setSlip(e.target.files?.[0]?.name ?? null)} />
                        <Upload size={20} color="#737300" /> {slip ? `แนบแล้ว: ${slip}` : "แนบสลิปการโอนเงิน"}
                      </label>
                      {!slip && <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => setSlip("slip-mockup.jpg")}>ใช้สลิปตัวอย่าง (mockup)</button>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <aside className={`${s.card} ${s.buyBox}`}>
              <h2 className={s.h3}>สรุปคำสั่งซื้อ</h2>
              <div className={s.row} style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                <img src={coverSvg(c.title, c.cover)} alt="" style={{ width: 110, borderRadius: 8 }} />
                <div>
                  <div style={{ fontWeight: 600, lineHeight: 1.4 }}>{c.title}</div>
                  {c.creditType === "CPE" && <span className={`${s.badge} ${s.badgeOlive}`} style={{ marginTop: 6 }}>{c.credits} CPE</span>}
                </div>
              </div>
              <div style={{ margin: "1.2rem 0" }}>
                <div className={s.row} style={{ flexWrap: "nowrap" }}>
                  <input className={s.input} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="โค้ดส่วนลด" />
                  <button type="button" className={`${s.btn} ${s.btnOutline}`} onClick={apply} style={{ padding: "0.7rem 1rem" }}><TicketPercent size={16} /> ใช้</button>
                </div>
                {couponMsg && <div className={applied ? s.tiny : s.error} style={{ marginTop: 6, color: applied ? "#1f7a45" : undefined }}>{couponMsg}</div>}
              </div>
              <div className={s.sumRow}><span>ราคาคอร์ส</span><span>{baht(c.price)}</span></div>
              <div className={s.sumRow}><span>ส่วนลด</span><span>{applied ? `-${baht(applied.discount)}` : "—"}</span></div>
              <div className={s.sumRow}><span className={s.tiny}>รวมภาษีมูลค่าเพิ่มแล้ว</span><span className={s.tiny}>{baht(Math.round((total * 7) / 107))}</span></div>
              <div className={`${s.sumRow} ${s.sumTotal}`}><span>ยอดชำระ</span><span>{baht(total)}</span></div>
              <label className={s.row} style={{ margin: "1rem 0", cursor: "pointer", alignItems: "flex-start", flexWrap: "nowrap" }}>
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ accentColor: "#737300", width: 18, height: 18, marginTop: 3 }} />
                <span className={s.tiny}>ยอมรับเงื่อนไขการซื้อคอร์ส และนโยบายการคืนเงิน (ขอคืนได้ก่อนเรียนเกิน 50%)</span>
              </label>
              {error && <p className={s.error}>{error}</p>}
              <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnBlock}`} onClick={pay} disabled={busy}>
                {busy ? <><Loader2 size={18} className="animate-spin" /> กำลังดำเนินการ...</> : method === "bank_transfer" ? "ส่งหลักฐานการโอน" : `ชำระเงิน ${baht(total)}`}
              </button>
              <p className={s.tiny} style={{ textAlign: "center", marginTop: 10 }}><ShieldCheck size={14} style={{ verticalAlign: "-2px" }} /> การชำระเงินเป็นแบบจำลอง ไม่มีการตัดเงินจริง</p>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
