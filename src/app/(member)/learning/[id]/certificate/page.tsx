"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, Printer, ShieldCheck } from "lucide-react";
import s from "@/web/academy.module.css";
import { AcademySubnav } from "@/web/academy-ui";
import { CertificatePreview, useCertData } from "@/components/certificate";
import { activeEnrollment } from "@/web/learner";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/alert";

export default function CertificatePage() {
  const { id } = useParams<{ id: string }>();
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [enrollments] = useStore("enrollments");
  const [credits] = useStore("creditRecords");
  const build = useCertData();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(800);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.min(960, el.clientWidth - 32)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const c = courses.find((x) => x.id === id);
  const e = c ? activeEnrollment(enrollments, member?.id, c.id) : null;
  const credit = credits.find((r) => r.pharmacistId === member?.id && r.refId === id);

  return (
    <div>
      <AcademySubnav />
      <section className={s.section}>
        <div className={s.container}>
          <Link href={`/learning/${id}`} className={s.tiny} style={{ textDecoration: "none", display: "inline-flex", gap: 4, alignItems: "center", marginBottom: 12 }}>
            <ArrowLeft size={14} /> กลับหน้าคอร์ส
          </Link>
          {!e?.completed || !e.certificateCode ? (
            <div className={s.card}>
              <h1 className={s.h1}>ยังไม่ได้รับใบประกาศ</h1>
              <p className={s.muted}>เรียนให้จบและสอบผ่านแบบทดสอบท้ายคอร์สก่อน</p>
            </div>
          ) : (
            (() => {
              const { data, template } = build(e);
              return (
                <div className={s.stack} style={{ gap: "1.4rem" }}>
                  <div className={s.between}>
                    <div>
                      <h1 className={s.h1}>ใบประกาศนียบัตร</h1>
                      <p className={s.muted} style={{ margin: 0 }}>{c!.title}</p>
                    </div>
                    <div className={s.row}>
                      <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => window.print()}><Printer size={18} /> พิมพ์</button>
                      <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={() => toast("ดาวน์โหลด PDF (mockup)", "info")}><Download size={18} /> ดาวน์โหลด PDF</button>
                    </div>
                  </div>
                  <div ref={box} style={{ background: "#f0efe1", borderRadius: 15, padding: 16, display: "flex", justifyContent: "center" }}>
                    {template && <CertificatePreview t={template} data={data} width={w} />}
                  </div>
                  <div className={s.row} style={{ gap: "1rem" }}>
                    <div className={`${s.card} ${s.cardSand}`} style={{ flex: 1 }}>
                      <div className={s.tiny}>เลขที่ใบประกาศ</div>
                      <div style={{ fontWeight: 700 }}>{e.certificateCode}</div>
                      <div className={s.tiny} style={{ marginTop: 6 }}><ShieldCheck size={13} style={{ verticalAlign: "-2px" }} /> ผู้อื่นสแกน QR บนใบเพื่อตรวจสอบความถูกต้องได้</div>
                    </div>
                    {credit && (
                      <div className={`${s.card} ${s.cardSand}`} style={{ flex: 1 }}>
                        <div className={s.tiny}>หน่วยกิต CPE</div>
                        <div style={{ fontWeight: 700 }}>{credit.credits} หน่วยกิต</div>
                        <div className={s.tiny} style={{ marginTop: 6 }}>
                          {credit.reportStatus === "submitted" ? "ส่งให้สภาเภสัชกรรมแล้ว" : "รอส่งให้สภาเภสัชกรรม (ภายใน 30 วัน)"} · รหัสกิจกรรม {credit.activityCode || "-"}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </section>
    </div>
  );
}
