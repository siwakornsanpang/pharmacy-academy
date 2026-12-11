"use client";

import type { CertificateTemplate, Enrollment } from "@/lib/mock/types";
import { useStore } from "@/lib/store";

export interface CertData {
  name: string;
  license: string;
  course: string;
  date: string;
  credits: number | null;
  code: string;
}

export const SAMPLE_CERT: CertData = {
  name: "ภญ.ตัวอย่าง ผู้เรียนดี",
  license: "ภ.12345",
  course: "การดูแลผู้ป่วยเบาหวานสำหรับเภสัชกร",
  date: "3 ธันวาคม 2569",
  credits: 3,
  code: "PA-2026-00001",
};

/** QR จำลอง: ลายตารางที่สร้างจากเลขที่ใบประกาศ (ระบบจริงใช้ QR ที่ลิงก์ไปหน้าตรวจสอบ) */
export function FakeQr({ value, size }: { value: string; size: number }) {
  const n = 21;
  let h = 2166136261;
  const bits: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h ^= value.charCodeAt(i % value.length) + i;
    h = Math.imul(h, 16777619) >>> 0;
    bits.push((h & 3) === 0 || (h & 7) === 5);
  }
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const finderOn = (x: number, y: number) => {
    const fx = x >= n - 7 ? x - (n - 7) : x;
    const fy = y >= n - 7 ? y - (n - 7) : y;
    return fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
  };
  const c = size / n;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ background: "white" }}>
      {Array.from({ length: n * n }, (_, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        const on = finder(x, y) ? finderOn(x, y) : bits[i];
        return on ? <rect key={i} x={x * c} y={y * c} width={c + 0.2} height={c + 0.2} fill="#111" /> : null;
      })}
    </svg>
  );
}

function fill(text: string, d: CertData) {
  return text
    .replaceAll("{course}", d.course)
    .replaceAll("{date}", d.date)
    .replaceAll("{credits}", d.credits != null ? String(d.credits) : "-")
    .replaceAll("{code}", d.code);
}

/** แสดงใบประกาศตามแม่แบบ — ขนาดปรับตาม width (สัดส่วน A4) */
export function CertificatePreview({ t, data, width = 640 }: { t: CertificateTemplate; data: CertData; width?: number }) {
  const landscape = t.orientation === "landscape";
  const height = landscape ? width * (210 / 297) : width * (297 / 210);
  const u = width / 100; // หน่วยอ้างอิงตามความกว้าง
  return (
    <div
      style={{
        width,
        height,
        background: "linear-gradient(180deg,#fffdf6,#fbf8ec)",
        position: "relative",
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        color: "#2b2b2b",
        fontFamily: "var(--font-kanit), sans-serif",
        overflow: "hidden",
        flex: "0 0 auto",
      }}
    >
      <div style={{ position: "absolute", inset: u * 1.6, border: `${u * 0.45}px solid ${t.accent}` }} />
      <div style={{ position: "absolute", inset: u * 2.6, border: `${u * 0.12}px solid ${t.accent}` }} />
      <div style={{ position: "absolute", inset: u * 4, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        {t.showLogo && <img src="/favicon.ico" alt="" style={{ width: u * 9, height: u * 9, marginTop: u * 0.5 }} />}
        <div style={{ fontSize: u * 4.6, fontWeight: 700, color: t.accent, marginTop: u * 1, letterSpacing: u * 0.1 }}>{t.heading}</div>
        <div style={{ fontSize: u * 1.8, marginTop: u * 1.4 }}>{t.intro}</div>
        <div style={{ fontSize: u * 3.8, fontWeight: 600, marginTop: u * 1.2, borderBottom: `${u * 0.1}px solid #bbb`, padding: `0 ${u * 4}px ${u * 0.6}px` }}>
          {data.name}
        </div>
        <div style={{ fontSize: u * 1.4, color: "#666", marginTop: u * 0.5 }}>เลขที่ใบอนุญาต {data.license}</div>
        <div style={{ fontSize: u * 1.9, marginTop: u * 1.4, whiteSpace: "pre-line", lineHeight: 1.5 }}>{fill(t.body, data)}</div>
        {t.showCredits && data.credits != null && (
          <div style={{ fontSize: u * 1.7, marginTop: u * 0.8, color: t.accent, fontWeight: 600 }}>
            หน่วยกิตการศึกษาต่อเนื่อง {data.credits} หน่วยกิต
          </div>
        )}
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", justifyContent: "center", gap: u * 8, width: "100%" }}>
          {t.signers.map((sg, i) => (
            <div key={i} style={{ textAlign: "center", minWidth: u * 22 }}>
              <div style={{ fontFamily: "cursive", fontSize: u * 2.6, color: "#1f3b70", height: u * 3.6 }}>{sg.name.replace(/^ภ[กญ]\./, "")}</div>
              <div style={{ borderTop: `${u * 0.1}px solid #999`, paddingTop: u * 0.4, fontSize: u * 1.5 }}>({sg.name})</div>
              <div style={{ fontSize: u * 1.3, color: "#666" }}>{sg.position}</div>
            </div>
          ))}
        </div>
      </div>
      {t.showQr && (
        <div style={{ position: "absolute", right: u * 4.2, bottom: u * 4.2, textAlign: "center" }}>
          <FakeQr value={data.code} size={u * 9} />
          <div style={{ fontSize: u * 1, color: "#666", marginTop: u * 0.3 }}>สแกนเพื่อตรวจสอบ</div>
        </div>
      )}
      <div style={{ position: "absolute", left: u * 4.2, bottom: u * 4.2, fontSize: u * 1.1, color: "#777" }}>เลขที่ {data.code}</div>
    </div>
  );
}

/** สร้างข้อมูลใบประกาศจริงจากการลงทะเบียน */
export function useCertData() {
  const [pharmacists] = useStore("pharmacists");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const [templates] = useStore("certificateTemplates");
  return (e: Enrollment): { data: CertData; template: CertificateTemplate | undefined } => {
    const p = pharmacists.find((x) => x.id === e.pharmacistId);
    const ref = e.kind === "course" ? courses.find((c) => c.id === e.refId) : articles.find((a) => a.id === e.refId);
    const tplId = e.kind === "course" ? courses.find((c) => c.id === e.refId)?.certificateTemplateId : undefined;
    const template = templates.find((t) => t.id === tplId) ?? templates.find((t) => t.isDefault) ?? templates[0];
    return {
      template,
      data: {
        name: p?.name ?? "-",
        license: p?.license ?? "-",
        course: ref?.title ?? "-",
        date: e.completedAt ? new Date(e.completedAt).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" }) : "-",
        credits: ref && ref.creditType === "CPE" ? ref.credits : null,
        code: e.certificateCode ?? "-",
      },
    };
  };
}

