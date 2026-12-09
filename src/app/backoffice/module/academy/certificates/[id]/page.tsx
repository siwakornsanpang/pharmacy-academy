"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import type { CertificateTemplate } from "@/lib/mock/types";
import { Badge, Card, Field, Page, PageHeader, Segment, s } from "@/components/ui";
import { CertificatePreview, SAMPLE_CERT } from "@/components/certificate";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
const ACCENTS = ["#737300", "#3b6b9a", "#2f7d5b", "#8a5a2b", "#7a4f9a", "#9b3b3b", "#1f2937"];

export default function CertificateTemplatePage() {
  const { id } = useParams<{ id: string }>();
  const [templates] = useStore("certificateTemplates");
  const t = templates.find((x) => x.id === id);
  if (!t) return <Page><PageHeader title="ไม่พบแม่แบบ" crumbs={[{ label: "ใบประกาศ", href: `${A}/certificates` }]} /></Page>;
  return <Editor key={t.id} initial={t} />;
}

function Editor({ initial }: { initial: CertificateTemplate }) {
  const router = useRouter();
  const [, setTemplates] = useStore("certificateTemplates");
  const [courses] = useStore("courses");
  const [templates] = useStore("certificateTemplates");
  const [t, setT] = useState(initial);
  const set = <K extends keyof CertificateTemplate>(k: K, v: CertificateTemplate[K]) => setT((p) => ({ ...p, [k]: v }));
  const defaultId = templates.find((x) => x.isDefault)?.id;
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(600);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth - 32));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const usedBy = courses.filter((c) => c.hasCertificate && (c.certificateTemplateId ?? defaultId) === t.id);

  const save = () => {
    if (!t.name.trim()) return toast("กรุณาตั้งชื่อแม่แบบ", "warning");
    if (!t.signers.length) return toast("ต้องมีผู้ลงนามอย่างน้อย 1 คน", "warning");
    setTemplates((l) => l.map((x) => (x.id === t.id ? { ...t, updatedAt: new Date().toISOString() } : x)));
    toast("บันทึกแม่แบบแล้ว");
    router.push(`${A}/certificates`);
  };

  return (
    <Page wide>
      <PageHeader
        title={`แก้ไขแม่แบบ: ${t.name}`}
        subtitle="ปรับข้อความ สี ผู้ลงนาม และ QR — ดูผลทางขวาทันที"
        crumbs={[{ label: "ใบประกาศ", href: `${A}/certificates` }, { label: t.name }]}
        actions={<button className={s.primary} type="button" onClick={save}><Save size={16} /> บันทึกแม่แบบ</button>}
      />
      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 400px) minmax(0, 1fr)", gap: "1.1rem", alignItems: "start" }}>
        <div>
          <Card title="ทั่วไป">
            <div className={s.stack}>
              <Field label="ชื่อแม่แบบ"><input value={t.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="แนวกระดาษ">
                <Segment<CertificateTemplate["orientation"]> value={t.orientation} onChange={(v) => set("orientation", v)} options={[{ id: "landscape", label: "แนวนอน" }, { id: "portrait", label: "แนวตั้ง" }]} />
              </Field>
              <Field label="สีหลัก">
                <div className={s.row}>
                  {ACCENTS.map((c) => (
                    <button key={c} type="button" onClick={() => set("accent", c)} style={{ width: 28, height: 28, borderRadius: 999, background: c, border: t.accent === c ? "3px solid #111" : "2px solid white", boxShadow: "0 0 0 1px #ddd6bf", cursor: "pointer" }} />
                  ))}
                </div>
              </Field>
            </div>
          </Card>
          <Card title="ข้อความ" sub="ใช้ {course} {date} {credits} {code} แทนข้อมูลจริงของแต่ละคน">
            <div className={s.stack}>
              <Field label="หัวเรื่อง"><input value={t.heading} onChange={(e) => set("heading", e.target.value)} /></Field>
              <Field label="ข้อความก่อนชื่อผู้รับ"><input value={t.intro} onChange={(e) => set("intro", e.target.value)} /></Field>
              <Field label="ข้อความหลังชื่อผู้รับ"><textarea value={t.body} onChange={(e) => set("body", e.target.value)} /></Field>
            </div>
          </Card>
          <Card title="องค์ประกอบ">
            <div className={s.stack}>
              <label className={s.check}><input type="checkbox" checked={t.showLogo} onChange={(e) => set("showLogo", e.target.checked)} /> โลโก้สภาเภสัชกรรม</label>
              <label className={s.check}><input type="checkbox" checked={t.showCredits} onChange={(e) => set("showCredits", e.target.checked)} /> แสดงหน่วยกิต CPE (เฉพาะคอร์สที่มี)</label>
              <label className={s.check}><input type="checkbox" checked={t.showQr} onChange={(e) => set("showQr", e.target.checked)} /> QR code สำหรับตรวจสอบใบประกาศ</label>
            </div>
          </Card>
          <Card
            title="ผู้ลงนาม"
            sub="ระบบจริงอัปโหลดไฟล์ภาพลายเซ็น (mockup แสดงเป็นตัวเขียน)"
            actions={
              t.signers.length < 3 ? (
                <button className={`${s.ghost} ${s.small}`} type="button" onClick={() => set("signers", [...t.signers, { name: "", position: "" }])}><Plus size={14} /> เพิ่ม</button>
              ) : undefined
            }
          >
            <div className={s.stack}>
              {t.signers.map((sg, i) => (
                <div key={i} className={s.questionCard}>
                  <div className={s.between} style={{ marginBottom: 6 }}>
                    <span className={s.strong}>ผู้ลงนามคนที่ {i + 1}</span>
                    <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => set("signers", t.signers.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
                  </div>
                  <div className={s.stack}>
                    <input className={s.input} value={sg.name} placeholder="ชื่อ-นามสกุล" onChange={(e) => set("signers", t.signers.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                    <input className={s.input} value={sg.position} placeholder="ตำแหน่ง" onChange={(e) => set("signers", t.signers.map((x, j) => (j === i ? { ...x, position: e.target.value } : x)))} />
                    <button className={`${s.ghost} ${s.small}`} type="button" onClick={() => toast("อัปโหลดภาพลายเซ็น (mockup)", "info")}>อัปโหลดลายเซ็น</button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div style={{ position: "sticky", top: 90 }}>
          <Card title="ตัวอย่าง" sub="แสดงด้วยข้อมูลตัวอย่าง">
            <div ref={boxRef} style={{ display: "flex", justifyContent: "center", background: "#f3f1e4", borderRadius: 10, padding: 16 }}>
              <CertificatePreview t={t} data={SAMPLE_CERT} width={Math.max(280, t.orientation === "landscape" ? Math.min(760, boxW) : Math.min(480, boxW * 0.7))} />
            </div>
          </Card>
          <Card title={`คอร์สที่ใช้แม่แบบนี้ (${usedBy.length})`} sub={t.isDefault ? "แม่แบบหลัก — คอร์สที่ไม่ได้เลือกแม่แบบจะใช้แม่แบบนี้" : "เลือกแม่แบบได้ที่หน้าแก้ไขคอร์ส ขั้นตอนตั้งค่าเปิดเรียน"}>
            <div className={s.row}>
              {usedBy.length === 0 && <span className={s.muted}>ยังไม่มี</span>}
              {usedBy.map((c) => (
                <Link key={c.id} href={`${A}/courses/${c.id}`} className={`${s.badge} ${s.brand}`} style={{ textDecoration: "none" }}>{c.title}</Link>
              ))}
            </div>
            {t.isDefault && <div style={{ marginTop: 8 }}><Badge tone="brand">แม่แบบหลัก</Badge></div>}
          </Card>
        </div>
      </div>
    </Page>
  );
}
