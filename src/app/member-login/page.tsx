"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Lock, User } from "lucide-react";
import styles from "./login.module.css";
import { useStore } from "@/lib/store";
import { loginMember } from "@/web/member";
import "@/web/member.css";

// Mockup: เข้าด้วยเลข ภ. ของเภสัชกรในข้อมูลตัวอย่าง (ชุดเดียวกับหลังบ้าน) รหัสผ่านอะไรก็ได้ OTP = 123456
const MOCK_OTP = "123456";

export default function MemberLoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const router = useRouter();
  const search = useSearchParams();
  const [pharmacists] = useStore("pharmacists");
  const demo = pharmacists.filter((p) => p.status === "active").slice(1, 4);
  const [id, setId] = useState(demo[0]?.license ?? "");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"login" | "otp">("login");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");

  const norm = (x: string) => x.replace(/^ภ\.?/, "").replace(/\D/g, "");
  const target = pharmacists.find((p) => norm(p.license) === norm(id));

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return setError("ไม่พบเลขที่ใบอนุญาตนี้");
    if (target.status !== "active") return setError("บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อสภาเภสัชกรรม");
    setError("");
    setStep("otp");
  };

  const verify = () => {
    if (otp.join("") !== MOCK_OTP) return setError("รหัส OTP ไม่ถูกต้อง");
    loginMember(target!.id);
    router.replace(search.get("next") || "/learning");
  };

  const onOtp = (i: number, v: string) => {
    if (v.length > 1 || !/^\d*$/.test(v)) return;
    const next = [...otp];
    next[i] = v;
    setOtp(next);
    if (v && i < 5) document.getElementById(`otp-${i + 1}`)?.focus();
  };

  return (
    <div className={`${styles.loginWrapper} ThaiFont memberSite`} style={{ minHeight: "100vh" }}>
      <main className={styles.main}>
        <div className={styles.loginCard}>
          <div className={styles.cardLeft}>
            <img src="/images/public/login/Column.png" alt="Pharmacist" className={styles.pharmacistImg} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <div className={styles.cardRight}>
            {step === "login" ? (
              <>
                <div className={styles.formHeader}>
                  <img src="/images/public/icon.jpg" alt="Logo" width={80} height={80} className={styles.formLogo} />
                  <h2>ระบบบริการผู้ประกอบวิชาชีพเภสัชกรรม</h2>
                  <div className={styles.mockBadge}>
                    <div className={styles.mockItem}>
                      <span className={styles.mockLabel}>บัญชีทดลอง (เลข ภ.):</span>
                      <span className={styles.mockValue}>
                        {demo.map((p, i) => (
                          <button key={p.id} type="button" onClick={() => setId(p.license)} style={{ textDecoration: "underline", marginLeft: i ? 8 : 0, cursor: "pointer" }}>
                            {p.license}
                          </button>
                        ))}
                      </span>
                    </div>
                    <div className={styles.mockItem}>
                      <span className={styles.mockLabel}>รหัสผ่าน:</span>
                      <span className={styles.mockValue}>อะไรก็ได้</span>
                    </div>
                  </div>
                </div>
                <form className={styles.form} onSubmit={handleLogin}>
                  <div className={styles.inputGroup}>
                    <div className={styles.inputWrapper}>
                      <User className={styles.inputIcon} size={20} />
                      <input type="text" placeholder="ระบุเลขที่ใบอนุญาต ฯ" value={id} onChange={(e) => setId(e.target.value)} />
                    </div>
                  </div>
                  <div className={styles.inputGroup}>
                    <div className={styles.inputWrapper}>
                      <Lock className={styles.inputIcon} size={20} />
                      <input type="password" placeholder="รหัสผ่าน" value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                  </div>
                  {target && <p style={{ fontSize: "0.85rem", color: "#4b5563", margin: 0 }}>บัญชี: {target.name}</p>}
                  {error && <p className={styles.errorMessage}>{error}</p>}
                  <button type="submit" className={styles.submitBtn}>เข้าสู่ระบบ</button>
                  <div className={styles.formLinks}>
                    <span>เข้าสู่ระบบครั้งแรก</span>
                    <span>ลืมรหัสผ่าน</span>
                  </div>
                </form>
              </>
            ) : (
              <div className={styles.otpContent}>
                <h2 className={styles.otpTitle}>ยืนยันรหัส OTP</h2>
                <p className={styles.otpSubtitle}>
                  กรอกรหัสยืนยัน OTP ที่ส่งไปยังเบอร์โทรศัพท์มือถือ
                  <br />
                  {target?.phone.replace(/^\d{3}-\d{3}/, "XXX-XXX")} รหัสอ้างอิง : A0990
                </p>
                <div className={styles.mockBadge}>
                  <div className={styles.mockItem}>
                    <span className={styles.mockLabel}>Mock OTP:</span>
                    <span className={styles.mockValue} style={{ fontSize: "1.2rem", fontWeight: "bold" }}>{MOCK_OTP}</span>
                  </div>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); verify(); }}>
                  <div className={styles.otpInputGroup}>
                    {otp.map((d, i) => (
                      <input key={i} id={`otp-${i}`} type="text" maxLength={1} className={styles.otpInput} value={d} onChange={(e) => onOtp(i, e.target.value)} autoComplete="off" />
                    ))}
                  </div>
                  {error && <p className={styles.otpErrorMessage}>{error}</p>}
                  <button type="submit" className={styles.submitBtn}>ยืนยัน OTP</button>
                </form>
                <p className={styles.resendText}>
                  ยังไม่ได้รับรหัส? <button type="button" className={styles.resendLink} onClick={() => setOtp(MOCK_OTP.split(""))}>ใส่รหัสทดลองให้</button>
                </p>
                <div className={styles.backToLogin} onClick={() => { setStep("login"); setError(""); setOtp(["", "", "", "", "", ""]); }}>
                  <ChevronLeft size={20} />
                  <span>กลับไปหน้าเข้าสู่ระบบ</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
