"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle2, Copy, Pencil, Plus, Search, Star, Trash2, XCircle } from "lucide-react";
import type { CertificateTemplate, Enrollment } from "@/lib/mock/types";
import { Badge, Card, Modal, Page, PageHeader, Tabs, s } from "@/components/ui";
import { CertificatePreview, SAMPLE_CERT, useCertData } from "@/components/certificate";
import { useStore, newId } from "@/lib/store";
import { dateTh } from "@/lib/format";
import { confirmDialog, info, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
type Tab = "templates" | "issued" | "verify";

export default function CertificatesPage() {
  const [tab, setTab] = useState<Tab>("templates");
  return (
    <Page wide>
      <PageHeader title="ใบประกาศ" subtitle="ออกแบบแม่แบบใบประกาศ ดูใบที่ออกแล้ว และตรวจสอบความถูกต้อง" crumbs={[{ label: "ใบประกาศ" }]} />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "templates", label: "แม่แบบใบประกาศ" },
          { id: "issued", label: "ใบประกาศที่ออกแล้ว" },
          { id: "verify", label: "ตรวจสอบใบประกาศ" },
        ]}
      />
      {tab === "templates" && <TemplatesTab />}
      {tab === "issued" && <IssuedTab />}
      {tab === "verify" && <VerifyTab />}
    </Page>
  );
}

function TemplatesTab() {
  const [templates, setTemplates] = useStore("certificateTemplates");
  const [courses] = useStore("courses");
  const defaultId = templates.find((t) => t.isDefault)?.id;
  const usage = (id: string) => courses.filter((c) => c.hasCertificate && (c.certificateTemplateId ?? defaultId) === id).length;

  const duplicate = (t: CertificateTemplate) => {
    setTemplates((l) => [...l, { ...t, id: newId("ct"), name: `${t.name} (สำเนา)`, isDefault: false, updatedAt: new Date().toISOString() }]);
    toast("คัดลอกแม่แบบแล้ว");
  };
  const setDefault = (id: string) => setTemplates((l) => l.map((t) => ({ ...t, isDefault: t.id === id })));
  const remove = async (t: CertificateTemplate) => {
    if (t.isDefault) return info("ลบไม่ได้", "แม่แบบหลักลบไม่ได้ ให้ตั้งแม่แบบอื่นเป็นหลักก่อน");
    const used = courses.filter((c) => c.certificateTemplateId === t.id);
    if (used.length) return info("ลบไม่ได้", `มีคอร์สใช้แม่แบบนี้อยู่ ${used.length} คอร์ส`);
    if (await confirmDialog(`ลบแม่แบบ "${t.name}"?`, undefined, true)) setTemplates((l) => l.filter((x) => x.id !== t.id));
  };
  const create = () => {
    const base = templates.find((t) => t.isDefault) ?? templates[0];
    const id = newId("ct");
    setTemplates((l) => [...l, { ...base, id, name: "แม่แบบใหม่", isDefault: false, updatedAt: new Date().toISOString() }]);
    window.location.href = `${A}/certificates/${id}`;
  };

  return (
    <>
      <div className={s.between} style={{ marginBottom: "1rem" }}>
        <span className={s.muted}>คอร์สที่ไม่ได้เลือกแม่แบบจะใช้ “แม่แบบหลัก”</span>
        <button className={s.primary} type="button" onClick={create}><Plus size={16} /> สร้างแม่แบบ</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "1.1rem" }}>
        {templates.map((t) => (
          <Card key={t.id}>
            <div style={{ display: "flex", justifyContent: "center", background: "#f3f1e4", borderRadius: 10, padding: 12, marginBottom: 10 }}>
              <CertificatePreview t={t} data={SAMPLE_CERT} width={300} />
            </div>
            <div className={s.between}>
              <div>
                <div className={s.row}>
                  <span className={s.strong}>{t.name}</span>
                  {t.isDefault && <Badge tone="brand"><Star size={12} /> แม่แบบหลัก</Badge>}
                </div>
                <div className={s.tiny}>
                  ใช้กับ {usage(t.id)} คอร์ส · ลายเซ็น {t.signers.length} · {t.showQr ? "มี QR" : "ไม่มี QR"} · แก้ไข {dateTh(t.updatedAt)}
                </div>
              </div>
              <div className={s.actions}>
                <Link className={s.iconBtn} href={`${A}/certificates/${t.id}`} title="แก้ไข"><Pencil size={16} /></Link>
                <button className={s.iconBtn} type="button" title="คัดลอก" onClick={() => duplicate(t)}><Copy size={16} /></button>
                {!t.isDefault && <button className={s.iconBtn} type="button" title="ตั้งเป็นแม่แบบหลัก" onClick={() => setDefault(t.id)}><Star size={16} /></button>}
                <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" title="ลบ" onClick={() => remove(t)}><Trash2 size={16} /></button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function IssuedTab() {
  const [enrollments] = useStore("enrollments");
  const [pharmacists] = useStore("pharmacists");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const build = useCertData();
  const [q, setQ] = useState("");
  const [viewing, setViewing] = useState<Enrollment | null>(null);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return enrollments
      .filter((e) => e.certificateCode && !e.revokedAt)
      .filter((e) => {
        if (!t) return true;
        const p = pharmacists.find((x) => x.id === e.pharmacistId);
        return e.certificateCode!.toLowerCase().includes(t) || p?.name.toLowerCase().includes(t) || p?.license.toLowerCase().includes(t);
      })
      .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  }, [enrollments, pharmacists, q]);

  return (
    <>
      <div className={s.toolbar}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเลขที่ใบประกาศ, ชื่อ, เลข ภ." />
        <span className={s.muted}>{rows.length} ใบ</span>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>เลขที่</th><th>ผู้ได้รับ</th><th>คอร์ส / บทความ</th><th>ออกเมื่อ</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className={s.empty}>ไม่พบรายการ</td></tr>}
            {rows.map((e) => {
              const p = pharmacists.find((x) => x.id === e.pharmacistId);
              const ref = e.kind === "course" ? courses.find((c) => c.id === e.refId) : articles.find((a) => a.id === e.refId);
              return (
                <tr key={e.id}>
                  <td className={s.mono}>{e.certificateCode}</td>
                  <td><Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link><div className={`${s.tiny} ${s.mono}`}>{p?.license}</div></td>
                  <td>{ref?.title}</td>
                  <td>{dateTh(e.completedAt)}</td>
                  <td className={s.right}>
                    <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                      <button className={`${s.ghost} ${s.small}`} type="button" onClick={() => setViewing(e)}>ดูใบประกาศ</button>
                      <button className={`${s.ghost} ${s.small}`} type="button" onClick={() => toast("ดาวน์โหลด PDF (mockup)", "info")}>PDF</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {viewing && (() => {
        const { data, template } = build(viewing);
        return (
          <Modal title={`ใบประกาศ ${viewing.certificateCode}`} onClose={() => setViewing(null)} wide>
            <div style={{ display: "flex", justifyContent: "center", background: "#f3f1e4", padding: 16, borderRadius: 10 }}>
              {template && <CertificatePreview t={template} data={data} width={820} />}
            </div>
          </Modal>
        );
      })()}
    </>
  );
}

function VerifyTab() {
  const [enrollments] = useStore("enrollments");
  const build = useCertData();
  const sample = enrollments.find((e) => e.certificateCode)?.certificateCode ?? "";
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ e: Enrollment | null; code: string } | null>(null);

  const verify = () => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    setResult({ e: enrollments.find((x) => x.certificateCode?.toUpperCase() === c) ?? null, code: c });
  };

  return (
    <div className={s.grid21}>
      <div>
        <Card title="ตรวจสอบใบประกาศ" sub="ใส่เลขที่ใบประกาศ หรือสแกน QR บนใบประกาศ — หน้านี้ในระบบจริงเปิดให้บุคคลภายนอกตรวจได้">
          <div className={s.row} style={{ flexWrap: "nowrap" }}>
            <input className={`${s.input} ${s.mono}`} value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && verify()} placeholder="เช่น PA-2026-00001" />
            <button className={s.primary} type="button" onClick={verify}><Search size={16} /> ตรวจสอบ</button>
          </div>
          {sample && <p className={s.tiny}>ลองเลขตัวอย่าง: <button type="button" className={s.link} style={{ border: 0, background: "none", cursor: "pointer" }} onClick={() => setCode(sample)}>{sample}</button></p>}
        </Card>
        {result && (
          result.e ? (() => {
            const { data, template } = build(result.e!);
            return (
              <Card title={<span style={{ color: "#2f7d5b", display: "flex", gap: 6, alignItems: "center" }}><CheckCircle2 size={18} /> ใบประกาศนี้ถูกต้อง</span>}>
                <dl className={s.kv} style={{ marginBottom: 12 }}>
                  <dt>เลขที่</dt><dd className={s.mono}>{data.code}</dd>
                  <dt>ผู้ได้รับ</dt><dd>{data.name} ({data.license})</dd>
                  <dt>หลักสูตร</dt><dd>{data.course}</dd>
                  <dt>วันที่ออก</dt><dd>{data.date}</dd>
                  {data.credits != null && <><dt>หน่วยกิต CPE</dt><dd>{data.credits}</dd></>}
                </dl>
                <div style={{ display: "flex", justifyContent: "center", background: "#f3f1e4", padding: 12, borderRadius: 10 }}>
                  {template && <CertificatePreview t={template} data={data} width={560} />}
                </div>
              </Card>
            );
          })() : (
            <Card title={<span style={{ color: "#b91c1c", display: "flex", gap: 6, alignItems: "center" }}><XCircle size={18} /> ไม่พบใบประกาศเลขที่ {result.code}</span>}>
              <p className={s.muted} style={{ margin: 0 }}>เลขที่นี้ไม่ได้ออกโดย Pharmacy Academy หรือถูกยกเลิกแล้ว</p>
            </Card>
          )
        )}
      </div>
      <Card title="QR บนใบประกาศทำงานยังไง">
        <ol style={{ paddingLeft: "1.2rem", margin: 0, lineHeight: 1.9 }}>
          <li>ทุกใบมีเลขที่ไม่ซ้ำกัน</li>
          <li>QR พาไปหน้าตรวจสอบพร้อมเลขที่</li>
          <li>หน้าตรวจสอบแสดงชื่อ หลักสูตร วันที่ จากฐานข้อมูล</li>
          <li>ถ้าใบถูกแก้ไขหรือปลอม ข้อมูลจะไม่ตรงหรือไม่พบเลขที่</li>
        </ol>
      </Card>
    </div>
  );
}
