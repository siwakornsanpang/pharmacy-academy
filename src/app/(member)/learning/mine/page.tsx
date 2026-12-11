"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Award, BookOpen, PlayCircle, Receipt } from "lucide-react";
import s from "@/web/academy.module.css";
import LearningBanner from "@/web/learning/LearningBanner";
import { AcademySubnav, baht } from "@/web/academy-ui";
import { coverSvg } from "@/web/academy";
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
    if (!c) return null;
    return (
      <Link key={e.id} href={e.completed ? `/learning/${c.id}` : `/learning/${c.id}/learn`} className={s.myCard}>
        <img src={coverSvg(c.title, c.cover)} alt="" className={s.myCover} />
        <div className={s.myBody}>
          <div style={{ fontWeight: 600, lineHeight: 1.4 }}>{c.title}</div>
          {e.source === "manual" && <span className={`${s.badge} ${s.badgeBlue}`} style={{ width: "fit-content" }}>ได้รับสิทธิ์จากสภาฯ</span>}
          <div className={s.progress}><div style={{ width: `${e.progress}%` }} /></div>
          <div className={s.between}>
            <span className={s.tiny}>{e.completed ? `จบเมื่อ ${dateTh(e.completedAt)}` : `เรียนไปแล้ว ${e.progress}%`}</span>
            <span className={s.tiny}>เรียนได้ถึง {dateTh(e.accessUntil ?? c.endAt)}</span>
          </div>
          <span className={`${s.btn} ${e.completed ? s.btnGhost : s.btnPrimary}`} style={{ marginTop: 4 }}>
            {e.completed ? <><Award size={16} /> ดูคอร์ส / ใบประกาศ</> : <><PlayCircle size={16} /> {e.progress ? "เรียนต่อ" : "เริ่มเรียน"}</>}
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div>
      <LearningBanner />
      <AcademySubnav />
      <section className={s.section}>
        <div className={s.container}>
          <div className={s.between} style={{ marginBottom: "1.4rem", flexWrap: "wrap" }}>
            <div>
              <h1 className={s.h1}>การเรียนของฉัน</h1>
              <p className={s.muted} style={{ margin: 0 }}>{member.name} · {member.license}</p>
            </div>
            <div className={s.row}>
              {[
                ["กำลังเรียน", learning.length],
                ["เรียนจบ", done.length],
                [`CPE ปี ${new Date().getFullYear() + 543}`, cpeYear],
              ].map(([k, v]) => (
                <div key={k} className={`${s.card} ${s.cardSand}`} style={{ padding: "0.7rem 1.1rem", textAlign: "center", minWidth: 110 }}>
                  <div className={s.tiny}>{k}</div>
                  <div style={{ fontWeight: 700, fontSize: "1.3rem", color: "#454500" }}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className={s.tabs}>
            {([
              ["learning", `กำลังเรียน (${learning.length})`],
              ["done", `เรียนจบแล้ว (${done.length})`],
              ["certs", `ใบประกาศ (${done.filter((e) => e.certificateCode).length})`],
              ["orders", `คำสั่งซื้อ (${myOrders.length})`],
            ] as [Tab, string][]).map(([k, l]) => (
              <button key={k} type="button" className={`${s.tab} ${tab === k ? s.tabOn : ""}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>

          {tab === "learning" && (learning.length ? <div className={s.myGrid}>{learning.map((e) => card(e.id))}</div> : <Empty />)}
          {tab === "done" && (done.length ? <div className={s.myGrid}>{done.map((e) => card(e.id))}</div> : <Empty text="ยังไม่มีคอร์สที่เรียนจบ" />)}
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
