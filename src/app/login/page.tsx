"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Lock, Eye, EyeOff, LogIn } from "lucide-react";
import styles from "./LoginPage.module.css";
import { loginMock } from "@/lib/session";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Mockup: กรอกอะไรก็เข้าได้ — ระบบจริงจะใช้การเข้าสู่ระบบของ backoffice สภา
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    loginMock(username);
    router.push("/backoffice");
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logoBox}>
            <img src="/favicon.ico" alt="" />
          </div>
          <h2 className={styles.title}>ยินดีต้อนรับ</h2>
          <p className={styles.subtitle}>เข้าสู่ระบบสภาเภสัชกรรม</p>
        </div>

        <div className={styles.formContainer}>
          <form onSubmit={handleLogin} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>ชื่อผู้ใช้งาน</label>
              <div className={styles.inputWrapper}>
                <div className={styles.inputIcon}>
                  <User size={18} />
                </div>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="กรอกชื่อผู้ใช้งาน"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>รหัสผ่าน</label>
              <div className={styles.inputWrapper}>
                <div className={styles.inputIcon}>
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  className={`${styles.inputField} pr-10`}
                  placeholder="กรอกรหัสผ่าน"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className={styles.togglePassword}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className={styles.optionsRow}>
              <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} />
                <span>จำรหัสผ่าน</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`${styles.submitButton} ${isLoading ? styles.loadingBtn : styles.activeBtn}`}
            >
              {isLoading ? <>กำลังเข้าสู่ระบบ...</> : <> <LogIn size={18} /> เข้าสู่ระบบ </>}
            </button>
          </form>
        </div>

        <div className={styles.footer}>
          &copy; สำนักงานเลขาธิการ สภาเภสัชกรรม อาคารมหิตลาธิเบศร
          <div style={{ marginTop: 8, color: "#555900", fontWeight: 600 }}>
            Mockup — กรอกชื่อผู้ใช้ใดก็ได้เพื่อเข้าระบบ
          </div>
        </div>
      </div>
    </div>
  );
}
