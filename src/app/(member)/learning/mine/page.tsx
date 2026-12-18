"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Award, BookOpen, Check, ChevronRight, PlayCircle, Receipt } from "lucide-react";
import s from "@/web/academy.module.css";
import LearningBanner from "@/web/learning/LearningBanner";
import MyCourseCard from "@/web/learning/MyCourseCard";
import pc from "@/web/learning/PopularCourses.module.css";
import sc from "@/web/learning/StatusCards.module.css";
import { baht } from "@/web/academy-ui";
import { useAuth } from "@/web/member";
import { useStore } from "@/lib/store";
import { dateTh, METHOD_LABEL } from "@/lib/format";

type Tab = "learning" | "done" | "certs" | "orders";

export default function MinePage() {
  return (
    <Suspense>
      <Mine />
    </Suspense>
  );
}

function Mine() {
  const search = useSearchParams();
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [enrollments] = useStore("enrollments");
  const [orders] = useStore("orders");
  const [credits] = useStore("creditRecords");
  const [categories] = useStore("categories");
  const [tab, setTab] = useState<Tab>((search.get("tab") as Tab) || "learning");
  if (!member) return null;

  const mine = enrollments.filter((e) => e.pharmacistId === member.id && e.kind === "course" && !e.revokedAt);
  const learning = mine.filter((e) => !e.completed);
  const done = mine.filter((e) => e.completed);
  const myOrders = orders.filter((o) => o.pharmacistId === member.id);
  const cpeYear = credits.filter((r) => r.pharmacistId === member.id && new Date(r.earnedAt).getFullYear() === new Date().getFullYear()).reduce((n, r) => n + r.credits, 0);

  const card = (eid: string) => {
    const e = mine.find((x) => x.id === eid)!;
    const c = courses.find((x) => x.id === e.refId);
    const cat = categories.find((x) => x.id === c?.categoryId);
    return c ? <MyCourseCard key={e.id} course={c} enrollment={e} categoryName={cat?.name} categoryColor={cat?.color} /> : null;
  };
  const thaiYear = new Date().getFullYear() + 543;
  const pendingOrders = myOrders.filter((o) => o.status === "PENDING").length;

  return (
    <div>
      <LearningBanner
        title="การเรียนของฉัน"
        subtitle={`${member.name} · ${member.license} — ติดตามคอร์สที่กำลังเรียน ใบประกาศ และหน่วยกิต CPE`}
        image="/images/public/news/header page.png"
        backHref="/learning"
        backLabel="กลับสู่ Pharmacy Academy"
      />

      <section className={`${sc.memberSection} ThaiFont`}>
        <div className={sc.container}>
          <div className={sc.header}>
            <h2 className={sc.title}>สถานะของฉัน</h2>
            <Link href="/learning/courses" className={sc.manageLink}>เลือกคอร์สเพิ่ม <ChevronRight size={16} /></Link>
          </div>
          <div className={sc.statusGrid}>
            <div className={sc.statusCard}>
              <img className={sc.oliveImage} alt="" src="/images/public/home-olive.png" />
              <div className={sc.cardContent}>
                <h3 className={sc.mainValue}>{cpeYear}</h3>
                <p className={sc.subLabel}>หน่วยกิต CPE ปี {thaiYear}</p>
                <p className={sc.metaText}>จากคอร์สที่เรียนจบใน Academy</p>
              </div>
              <div className={sc.checkCircle}><Award size={24} color="white" strokeWidth={2.5} /></div>
            </div>
            <div className={sc.statusCard}>
              <img className={sc.oliveImage} alt="" src="/images/public/home-olive.png" />
              <div className={sc.cardContent}>
                <h3 className={sc.mainValue}>{learning.length}</h3>
                <p className={sc.subLabel}>คอร์สที่กำลังเรียน</p>
                <p className={sc.metaText}>{pendingOrders ? `รอตรวจสอบการชำระเงิน ${pendingOrders} รายการ` : "เรียนต่อได้ทุกเมื่อ"}</p>
              </div>
              <div className={sc.checkCircle}><PlayCircle size={24} color="white" strokeWidth={2.5} /></div>
            </div>
            <div className={sc.statusCard}>
              <img className={sc.oliveImage} alt="" src="/images/public/home-olive.png" />
              <div className={sc.cardContent}>
                <h3 className={sc.mainValue}>{done.length}</h3>
                <p className={sc.subLabel}>คอร์สที่เรียนจบ</p>
                <p className={sc.metaText}>ใบประกาศ {done.filter((e) => e.certificateCode).length} ใบ</p>
              </div>
              <div className={sc.checkCircle}><Check size={24} color="white" strokeWidth={3} /></div>
            </div>
          </div>
        </div>
      </section>

      <section className={s.section} style={{ paddingTop: "1rem" }}>
        <div className={s.container}>
          <div className={s.uTabs}>
            {([
              ["learning", "กำลังเรียน", learning.length],
              ["done", "เรียนจบแล้ว", done.length],
              ["certs", "ใบประกาศ", done.filter((e) => e.certificateCode).length],
              ["orders", "คำสั่งซื้อ", myOrders.length],
            ] as [Tab, string, number][]).map(([k, l, n]) => (
              <button key={k} type="button" className={`${s.uTab} ${tab === k ? s.uTabOn : ""}`} onClick={() => setTab(k)}>
                {l}<span className={s.uTabCount}>{n}</span>
              </button>
            ))}
          </div>

          {tab === "learning" && (learning.length ? <div className={pc.grid} style={{ marginTop: 0 }}>{learning.map((e) => card(e.id))}</div> : <Empty />)}
          {tab === "done" && (done.length ? <div className={pc.grid} style={{ marginTop: 0 }}>{done.map((e) => card(e.id))}</div> : <Empty text="ยังไม่มีคอร์สที่เรียนจบ" />)}
          {tab === "certs" && (
            <div className={s.stack}>
              {done.filter((e) => e.certificateCode).length === 0 && <Empty text="ยังไม่มีใบประกาศ" />}
              {done.filter((e) => e.certificateCode).map((e) => {
                const c = courses.find((x) => x.id === e.refId);
                return (
                  <div key={e.id} className={`${s.card} ${s.between}`}>
                    <div className={s.row} style={{ flexWrap: "nowrap" }}>
                      <Award size={28} color="#737300" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{c?.title}</div>
                        <div className={s.tiny}>เลขที่ {e.certificateCode} · ออกเมื่อ {dateTh(e.completedAt)}</div>
                      </div>
                    </div>
                    <Link href={`/learning/${e.refId}/certificate`} className={`${s.btn} ${s.btnGhost}`}>ดูใบประกาศ</Link>
                  </div>
                );
              })}
            </div>
          )}
          {tab === "orders" && (
            <div className={s.stack}>
              {myOrders.length === 0 && <Empty text="ยังไม่มีคำสั่งซื้อ" />}
              {myOrders.map((o) => (
                <div key={o.id} className={`${s.card} ${s.between}`} style={{ flexWrap: "wrap" }}>
                  <div className={s.row} style={{ flexWrap: "nowrap" }}>
                    <Receipt size={26} color="#737300" />
                    <div>
                      <div style={{ fontWeight: 600 }}>{o.items.map((i) => i.title).join(", ")}</div>
                      <div className={s.tiny}>
                        {o.orderNo} · {dateTh(o.createdAt, true)} · {METHOD_LABEL[o.method]}{o.couponCode ? ` · คูปอง ${o.couponCode}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className={s.row}>
                    <b>{baht(o.total)}</b>
                    <span className={`${s.badge} ${o.status === "PAID" ? s.badgeGreen : o.status === "PENDING" ? s.badgeAmber : o.status === "REFUNDED" ? s.badgeBlue : s.badgeGray}`}>
                      {o.status === "PAID" ? "ชำระแล้ว" : o.status === "PENDING" ? "รอตรวจสอบ" : o.status === "REFUNDED" ? "คืนเงินแล้ว" : "ยกเลิก"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Empty({ text = "ยังไม่ได้ลงทะเบียนคอร์ส" }: { text?: string }) {
  return (
    <div className={s.card} style={{ textAlign: "center", padding: "3rem" }}>
      <BookOpen size={40} color="#cdcaa5" />
      <p className={s.muted}>{text}</p>
      <Link href="/learning/courses" className={`${s.btn} ${s.btnPrimary}`}>เลือกคอร์สเรียน</Link>
    </div>
  );
}
