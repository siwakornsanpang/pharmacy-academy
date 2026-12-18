"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Clock3,
  CreditCard,
  FileCheck2,
  FileText,
  FlaskConical,
  IdCard,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
  TicketPercent,
  Upload,
  UserRound,
  XCircle,
} from "lucide-react";
import f from "@/web/meeting/checkout-flow.module.css";
import { CheckoutProgress } from "@/web/meeting/CheckoutProgress";
import s from "@/web/academy.module.css";
import { baht } from "@/web/academy-ui";
import { courseMinutes, durationLabel } from "@/web/academy";
import { activeEnrollment, checkout, pendingOrder, validateCoupon } from "@/web/learner";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { FakeQr } from "@/components/certificate";
import type { Coupon, Order, PayMethod } from "@/lib/mock/types";

/**
 * ซื้อคอร์ส — 3 ขั้นตอนแบบเดียวกับการลงทะเบียนงานประชุมของ pharmacy-web
 * 1) ตรวจสอบสิทธิ์ (ข้อมูลผู้ซื้อ คูปอง ใบกำกับภาษี) → 2) ชำระเงิน (เลือกช่องทาง) → 3) เสร็จสิ้น
 */
type Step = "checkout" | "payment" | "success";

const METHODS: { id: PayMethod; label: string; sub: string; icon: React.ReactNode }[] = [
  { id: "promptpay", label: "PromptPay (QR)", sub: "สแกนจ่ายผ่านแอปธนาคาร ได้สิทธิ์เรียนทันที", icon: <QrCode size={20} /> },
  { id: "credit_card", label: "บัตรเครดิต / เดบิต", sub: "Visa, Mastercard, JCB ได้สิทธิ์เรียนทันที", icon: <CreditCard size={20} /> },
  { id: "bank_transfer", label: "โอนเงินผ่านธนาคาร", sub: "แนบสลิป เจ้าหน้าที่ตรวจสอบภายใน 1 วันทำการ", icon: <Building2 size={20} /> },
];
const HOLD_SECONDS = 15 * 60;

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [videos] = useStore("videos");
  const [enrollments] = useStore("enrollments");
  const [orders] = useStore("orders");

  const [step, setStep] = useState<Step>("checkout");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ coupon: Coupon; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [wantTax, setWantTax] = useState(false);
  const [taxType, setTaxType] = useState<"individual" | "juristic">("individual");
  const [tax, setTax] = useState({ name: "", taxId: "", address: "" });
  const [agree, setAgree] = useState(false);
  const [method, setMethod] = useState<PayMethod>("promptpay");
  const [slip, setSlip] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(HOLD_SECONDS);
  const [done, setDone] = useState<Order | null>(null);
  const [error, setError] = useState("");

  // นับถอยหลังเวลาถือราคาในขั้นชำระเงิน
  useEffect(() => {
    if (step !== "payment") return;
    const t = window.setInterval(() => setSecondsLeft((x) => Math.max(0, x - 1)), 1000);
    return () => window.clearInterval(t);
  }, [step]);

  useEffect(() => {
    if (member && !tax.name) setTax((t) => ({ ...t, name: member.name }));
  }, [member, tax.name]);

  const c = courses.find((x) => x.id === id && x.status === "published");
  if (!c || !member) return null;

  const enrolled = activeEnrollment(enrollments, member.id, c.id);
  const pending = pendingOrder(orders, member.id, c.id);
  const total = Math.max(0, c.price - (applied?.discount ?? 0));
  const back = () => router.push(`/learning/${c.id}`);

  if (!done && (enrolled || pending || c.price === 0)) {
    return (
      <main className={`${f.page} ${f.centered} ThaiFont`}>
        <div className={f.stateCard}>
          <span className={f.stateIcon} style={{ background: "#f1f2e6", color: "#737300" }}>i</span>
          <h1>ไม่ต้องชำระเงิน</h1>
          <p>{enrolled ? "คุณมีสิทธิ์เรียนคอร์สนี้แล้ว" : pending ? `มีคำสั่งซื้อ ${pending.orderNo} รอตรวจสอบอยู่` : "คอร์สนี้เรียนฟรี ไม่ต้องชำระเงิน"}</p>
          <button type="button" className={f.primaryButton} onClick={back}>กลับไปหน้าคอร์ส</button>
        </div>
      </main>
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

  const toPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (wantTax && (!tax.name.trim() || !/^\d{13}$/.test(tax.taxId.trim()))) return setError("กรุณากรอกชื่อและเลขประจำตัวผู้เสียภาษี 13 หลัก");
    if (!agree) return setError("กรุณายืนยันว่าข้อมูลและยอดชำระถูกต้อง และยอมรับเงื่อนไขการคืนเงิน");
    setSecondsLeft(HOLD_SECONDS);
    setStep("payment");
    window.scrollTo({ top: 0 });
  };

  const pay = (ok: boolean) => {
    setError("");
    if (!ok) {
      setFailed(true);
      return;
    }
    if (method === "bank_transfer" && !slip) return setError("กรุณาแนบสลิปการโอนเงิน");
    setBusy(true);
    window.setTimeout(() => {
      const order = checkout(member, c, {
        method,
        coupon: applied?.coupon ?? null,
        discount: applied?.discount ?? 0,
        taxInvoice: wantTax ? tax : null,
        slipName: slip,
      });
      setBusy(false);
      setDone(order);
      setStep("success");
      window.scrollTo({ top: 0 });
    }, 900);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const minutes = courseMinutes(c, videos);

  const summary = (
    <aside className={f.summaryCard}>
      <div className={f.summaryTop}>
        <span className={f.summaryIcon}><CreditCard size={20} /></span>
        <div>
          <p className={f.eyebrow}>{step === "payment" ? "คำสั่งซื้อ" : "สรุปการสั่งซื้อ"}</p>
          <h2>รายการของคุณ</h2>
        </div>
      </div>
      <div className={f.summaryEvent}>{c.title}</div>
      <div className={f.summaryItems}>
        <div>
          <span><strong>ค่าลงทะเบียนคอร์ส</strong><small>เรียนได้ถึงสิ้นสุดคอร์ส</small></span>
          <b>{baht(c.price)}</b>
        </div>
        {applied && (
          <div>
            <span><strong>ส่วนลด</strong><small>คูปอง {applied.coupon.code}</small></span>
            <b style={{ color: "#b42318" }}>-{baht(applied.discount)}</b>
          </div>
        )}
      </div>
      <div className={f.entitlements}>
        <span>สิ่งที่ได้รับ</span>
        <small>{c.lessons.length} บทเรียน{c.exam ? " + แบบทดสอบท้ายคอร์ส" : ""}</small>
        {c.hasCertificate && <small>ใบประกาศเมื่อเรียนจบ</small>}
        {c.creditType === "CPE" && <small>{c.credits} หน่วยกิต CPE</small>}
      </div>
      <div className={f.totalRow}>
        <span>{step === "payment" ? "ยอดที่ต้องชำระ" : "ยอดรวม"}</span>
        <strong>{baht(total)}</strong>
      </div>
      {step === "checkout" ? (
        <>
          <button type="submit" form="course-checkout-form" className={f.primaryButton}>ยืนยันและไปชำระเงิน</button>
          <p className={f.secureNote}><ShieldCheck size={15} />ราคารวมภาษีมูลค่าเพิ่มแล้ว · ระบบจำลอง ไม่มีการตัดเงินจริง</p>
        </>
      ) : wantTax ? (
        <div className={f.invoiceStatus}><FileText size={15} />ขอใบกำกับภาษี · {tax.taxId.replace(/^(\d{3})\d{6}/, "$1******")}</div>
      ) : null}
    </aside>
  );

  return (
    <main className={`${f.page} ThaiFont`}>
      <div className={`${f.shell} ${step === "payment" ? f.paymentShell : step === "success" ? f.successShell : ""}`}>
        <header className={f.flowHeader}>
          <button type="button" className={f.backLink} onClick={back}><ChevronLeft size={19} />กลับไปดูรายละเอียดคอร์ส</button>
          <CheckoutProgress current={step} />
        </header>

        {step === "checkout" && (
          <form id="course-checkout-form" onSubmit={toPayment} className={f.checkoutGrid}>
            <div className={f.formColumn}>
              <section className={`${f.card} ${f.eventStrip}`}>
                <div className={f.eventIcon}><BookOpen size={24} /></div>
                <div>
                  <p className={f.eyebrow}>คอร์สที่กำลังซื้อ</p>
                  <h1>{c.title}</h1>
                  <div className={f.eventMeta}>
                    <span><UserRound size={16} />{c.instructor}</span>
                    <span><Clock size={16} />{durationLabel(minutes)} · {c.lessons.length} บทเรียน</span>
                    {c.creditType === "CPE" && <span><Award size={16} />{c.credits} หน่วยกิต CPE</span>}
                  </div>
                </div>
              </section>

              <section className={f.card}>
                <div className={f.sectionHeading}>
                  <div><p className={f.eyebrow}>ข้อมูลจากระบบ Pharmacy</p><h2>ข้อมูลผู้ซื้อ</h2></div>
                  <span className={f.verified}><ShieldCheck size={16} />ยืนยันแล้ว</span>
                </div>
                <div className={f.identityGrid}>
                  <div><UserRound size={18} /><span>ชื่อ–นามสกุล<strong>{member.name}</strong></span></div>
                  <div><IdCard size={18} /><span>เลขที่ใบอนุญาต<strong>{member.license}</strong></span></div>
                  <div><Mail size={18} /><span>อีเมล (รับใบเสร็จ)<strong>{member.email || "—"}</strong></span></div>
                  <div><Phone size={18} /><span>เบอร์โทรศัพท์<strong>{member.phone || "—"}</strong></span></div>
                </div>
                <p className={f.readOnlyNote}>ข้อมูลส่วนนี้อ่านจากบัญชี Pharmacy และแก้ไขในขั้นตอนนี้ไม่ได้</p>
              </section>

              <section className={f.card}>
                <div className={f.sectionHeading}>
                  <div><p className={f.eyebrow}>ส่วนลด</p><h2>คูปองส่วนลด</h2></div>
                  <span className={f.optionalBadge}>ไม่บังคับ</span>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <label className={f.field} style={{ flex: 1 }}>
                    <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="กรอกรหัสคูปอง เช่น WELCOME2026" />
                  </label>
                  <button type="button" className={f.secondaryButton} style={{ minHeight: 43, borderRadius: 10 }} onClick={apply} disabled={!code.trim()}>
                    <TicketPercent size={18} /> ใช้คูปอง
                  </button>
                </div>
                {couponMsg && <p style={{ margin: "10px 0 0", fontSize: 13, color: applied ? "#4b711b" : "#b42318" }}>{couponMsg}</p>}
              </section>

              <section className={f.card}>
                <div className={f.sectionHeading}>
                  <div><p className={f.eyebrow}>เอกสารการชำระเงิน</p><h2>ใบกำกับภาษี</h2></div>
                  <FileText size={22} />
                </div>
                <label className={f.toggleRow}>
                  <input type="checkbox" checked={wantTax} onChange={(e) => setWantTax(e.target.checked)} />
                  <span className={f.toggle}></span>
                  <span><strong>ต้องการขอใบกำกับภาษี</strong><small>ข้อมูลจะผูกกับคำสั่งซื้อนี้และไม่แก้ไขโปรไฟล์ Pharmacy</small></span>
                </label>
                {wantTax && (
                  <div className={f.invoicePanel}>
                    <div className={f.segmented} role="radiogroup" aria-label="ประเภทผู้เสียภาษี">
                      <label><input type="radio" checked={taxType === "individual"} onChange={() => setTaxType("individual")} /><span>บุคคลธรรมดา</span></label>
                      <label><input type="radio" checked={taxType === "juristic"} onChange={() => setTaxType("juristic")} /><span>นิติบุคคล</span></label>
                    </div>
                    <div className={f.formGrid}>
                      <label className={f.field}>
                        <span>ชื่อผู้เสียภาษี</span>
                        <input value={tax.name} onChange={(e) => setTax({ ...tax, name: e.target.value })} placeholder="ชื่อบุคคลหรือชื่อนิติบุคคล" />
                      </label>
                      <label className={f.field}>
                        <span>เลขประจำตัวผู้เสียภาษี</span>
                        <input value={tax.taxId} inputMode="numeric" onChange={(e) => setTax({ ...tax, taxId: e.target.value.replace(/\D/g, "").slice(0, 13) })} placeholder="13 หลัก" aria-invalid={tax.taxId.length > 0 && tax.taxId.length !== 13} />
                      </label>
                      <label className={`${f.field} ${f.fieldWide}`}>
                        <span>ที่อยู่</span>
                        <textarea rows={3} value={tax.address} onChange={(e) => setTax({ ...tax, address: e.target.value })} placeholder="เลขที่ อาคาร ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์" />
                      </label>
                    </div>
                  </div>
                )}
              </section>

              <label className={`${f.card} ${f.acknowledgement}`}>
                <input className={f.acknowledgementInput} type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>ฉันตรวจสอบข้อมูลผู้ซื้อและยอดชำระแล้วว่าถูกต้อง และยอมรับเงื่อนไขการคืนเงิน (ขอคืนได้ก่อนเรียนเกิน 50%)</span>
              </label>
              {error && <div className={f.errorSummary} role="alert">{error}</div>}
            </div>
            {summary}
          </form>
        )}

        {step === "payment" && (
          <div className={f.paymentGrid}>
            <section className={`${f.card} ${f.paymentCard}`}>
              <div className={f.mockBanner}>
                <FlaskConical size={20} />
                <div><strong>Payment Mock</strong><span>โหมดจำลองสำหรับทดสอบระบบ ไม่มีการตัดเงินจริง</span></div>
              </div>
              <div className={f.sectionHeading}>
                <div><p className={f.eyebrow}>ช่องทางชำระเงิน</p><h2>เลือกวิธีชำระเงิน</h2></div>
              </div>
              <div className={f.ticketList}>
                {METHODS.map((x) => (
                  <label key={x.id} className={`${f.ticketOption} ${method === x.id ? f.ticketSelected : ""}`}>
                    <input type="radio" name="method" checked={method === x.id} onChange={() => { setMethod(x.id); setFailed(false); setError(""); }} />
                    <span className={f.ticketControl}></span>
                    <span className={f.ticketBody}>
                      <span className={f.ticketTitle}>{x.label}</span>
                      <span className={f.ticketSessions}>{x.sub}</span>
                    </span>
                    <span style={{ color: "#737300" }}>{x.icon}</span>
                  </label>
                ))}
              </div>

              {secondsLeft === 0 ? (
                <div className={f.terminalState}>
                  <span><Clock3 /></span>
                  <h2>หมดเวลาชำระเงินแล้ว</h2>
                  <p>กรุณาเริ่มทำรายการใหม่อีกครั้ง</p>
                  <button type="button" className={f.primaryButton} onClick={() => setStep("checkout")}>กลับไปขั้นตอนแรก</button>
                </div>
              ) : (
                <>
                  <div className={`${f.holdTimer} ${secondsLeft <= 180 ? f.holdWarning : ""}`}>
                    <Clock3 size={20} />
                    <span>ระบบถือราคานี้ไว้ให้อีก<strong>{mm}:{ss}</strong></span>
                  </div>

                  {method === "promptpay" && (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 20 }}>
                      <div style={{ padding: 12, background: "#fff", borderRadius: 14, boxShadow: "0 7px 14px rgba(20,28,35,.1)" }}><FakeQr value={`promptpay:${c.id}:${total}`} size={168} /></div>
                      <span className={s.tiny} style={{ marginTop: 10 }}>สแกนด้วยแอปธนาคาร · ยอด {baht(total)}</span>
                    </div>
                  )}
                  {method === "credit_card" && (
                    <p className={s.muted} style={{ margin: "0 0 18px", fontSize: 14 }}>ระบบจริงจะพาไปหน้ากรอกบัตรของผู้ให้บริการชำระเงิน (2C2P) — เว็บนี้ไม่เก็บเลขบัตร</p>
                  )}
                  {method === "bank_transfer" && (
                    <div style={{ marginBottom: 18 }}>
                      <div className={f.summaryEvent} style={{ margin: "0 0 12px" }}>
                        ธนาคารกรุงไทย · ชื่อบัญชี สภาเภสัชกรรม · เลขที่ 000-0-00000-0 (ตัวอย่าง)
                      </div>
                      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <span className={f.verified} style={{ background: slip ? "#eff8ea" : "#f5f1df", color: slip ? "#4b711b" : "#716115" }}>
                          <Upload size={14} /> {slip ? `แนบแล้ว: ${slip}` : "ยังไม่ได้แนบสลิป"}
                        </span>
                        {!slip && <button type="button" className={f.secondaryButton} style={{ minHeight: 38 }} onClick={() => setSlip("slip-mockup.jpg")}>แนบสลิปตัวอย่าง (mockup)</button>}
                      </div>
                    </div>
                  )}

                  {failed && (
                    <div className={f.paymentFailed}>
                      <AlertTriangle size={20} />
                      <div><strong>จำลองการชำระเงินไม่สำเร็จ</strong><span>ยังถือราคาไว้ คุณลองชำระใหม่หรือเปลี่ยนช่องทางได้ก่อนหมดเวลา</span></div>
                    </div>
                  )}
                  {error && <div className={f.errorSummary} role="alert" style={{ marginBottom: 12 }}>{error}</div>}

                  {method === "bank_transfer" ? (
                    <button type="button" className={f.primaryButton} onClick={() => pay(true)} disabled={busy}>
                      <Upload size={18} />{busy ? "กำลังส่ง..." : "ส่งหลักฐานการโอน"}
                    </button>
                  ) : (
                    <div className={f.mockActions}>
                      <button type="button" className={f.successButton} onClick={() => pay(true)} disabled={busy}>
                        <CheckCircle2 size={19} />{busy ? "กำลังประมวลผล..." : "จำลองชำระเงินสำเร็จ"}
                      </button>
                      <button type="button" className={f.failureButton} onClick={() => pay(false)} disabled={busy}>
                        <XCircle size={19} />จำลองชำระเงินไม่สำเร็จ
                      </button>
                    </div>
                  )}
                  <button type="button" className={f.cancelButton} onClick={() => setStep("checkout")} disabled={busy}>ย้อนกลับไปแก้ไขข้อมูล</button>
                </>
              )}
            </section>
            {summary}
          </div>
        )}

        {step === "success" && done && (
          <>
            <section className={f.successHero}>
              <span className={f.successSeal} style={done.status === "PAID" ? undefined : { background: "#b7791f", borderColor: "#e9c98f" }}>
                {done.status === "PAID" ? <Check size={36} /> : <Clock3 size={34} />}
              </span>
              <p className={f.eyebrow}>{done.status === "PAID" ? "Payment complete" : "Waiting for verification"}</p>
              <h1>{done.status === "PAID" ? "ชำระเงินสำเร็จ" : "ส่งหลักฐานการโอนแล้ว"}</h1>
              <p>{done.status === "PAID" ? "เริ่มเรียนได้ทันที ใบเสร็จส่งไปที่อีเมลของคุณแล้ว (จำลอง)" : "เจ้าหน้าที่จะตรวจสอบสลิปและเปิดสิทธิ์เรียนภายใน 1 วันทำการ"}</p>
              <div className={f.orderCode}>ORDER · {done.orderNo}</div>
            </section>
            <section className={`${f.card} ${f.successEvent}`}>
              <div>
                <h2>{c.title}</h2>
                <span><UserRound size={17} />{c.instructor}</span>
                <span><FileCheck2 size={17} />{c.lessons.length} บทเรียน{c.exam ? " + แบบทดสอบท้ายคอร์ส" : ""}{c.creditType === "CPE" ? ` · ${c.credits} หน่วยกิต CPE` : ""}</span>
              </div>
              <div>
                <small>ยอดชำระ{done.discount > 0 ? ` (ลด ${baht(done.discount)})` : ""}</small>
                <strong>{baht(done.total)}</strong>
              </div>
            </section>
            {done.taxInvoice && (
              <section className={`${f.card} ${f.invoiceReceipt}`}>
                <FileCheck2 size={24} />
                <div>
                  <h2>รับคำขอใบกำกับภาษีแล้ว</h2>
                  <p>{done.taxInvoice.name} · {done.taxInvoice.taxId.replace(/^(\d{3})\d{6}/, "$1******")}</p>
                  <small>สถานะ: รอดำเนินการออกเอกสาร</small>
                </div>
              </section>
            )}
            <div className={f.successActions}>
              {done.status === "PAID" ? (
                <button type="button" className={f.primaryButton} onClick={() => router.push(`/learning/${c.id}/learn`)}>เริ่มเรียนเลย</button>
              ) : (
                <button type="button" className={f.primaryButton} onClick={() => router.push("/learning/mine?tab=orders")}>ดูคำสั่งซื้อของฉัน</button>
              )}
              <button type="button" className={f.secondaryButton} onClick={() => router.push("/learning/mine")}>ไปที่การเรียนของฉัน</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
