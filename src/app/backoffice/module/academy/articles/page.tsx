"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, CheckCircle2, ClipboardList, Eye, FileText, PenLine, Plus } from "lucide-react";
import { Badge, Cover, Page, PageHeader, StatCard, Stats, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh, num, STATUS_LABEL, STATUS_TONE } from "@/lib/format";

const A = "/backoffice/module/academy";

export default function ArticlesPage() {
  const [articles] = useStore("articles");
  const [categories] = useStore("categories");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return articles.filter((a) => (!t || a.title.toLowerCase().includes(t) || a.author.toLowerCase().includes(t)) && (!cat || a.categoryId === cat) && (!status || a.status === status));
  }, [articles, q, cat, status]);

  const takers = articles.reduce((n, a) => n + a.testTakers, 0);
  const passed = articles.reduce((n, a) => n + a.passed, 0);

  return (
    <Page wide>
      <PageHeader
        title="บทความทั้งหมด"
        subtitle="บทความวิชาการพร้อมแบบทดสอบท้ายบทความเพื่อรับหน่วยกิต"
        crumbs={[{ label: "บทความ" }]}
        actions={<Link className={s.primary} href={`${A}/articles/new`}><Plus size={16} /> เขียนบทความ</Link>}
      />
      <Stats>
        <StatCard icon={<FileText size={22} />} label="บทความทั้งหมด" value={articles.length} />
        <StatCard icon={<CheckCircle2 size={22} />} label="เผยแพร่" value={articles.filter((a) => a.status === "published").length} />
        <StatCard icon={<PenLine size={22} />} label="ฉบับร่าง" value={articles.filter((a) => a.status === "draft").length} />
        <StatCard icon={<Eye size={22} />} label="ยอดอ่านรวม" value={num(articles.reduce((n, a) => n + a.views, 0))} />
        <StatCard icon={<ClipboardList size={22} />} label="ทำแบบทดสอบ" value={num(takers)} hint={`อัตราผ่าน ${takers ? Math.round((passed / takers) * 100) : 0}%`} />
      </Stats>

      <div className={s.toolbar}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อบทความหรือผู้เขียน" />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">ทุกสถานะ</option>
          <option value="published">เผยแพร่</option>
          <option value="draft">ฉบับร่าง</option>
          <option value="archived">เก็บถาวร</option>
        </select>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr><th>บทความ</th><th>หมวดหมู่</th><th className={s.right}>ราคา</th><th className={s.center}>หน่วยกิต</th><th className={s.center}>แบบทดสอบ</th><th className={s.center}>ยอดอ่าน</th><th className={s.center}>ผ่าน / ทำ</th><th>เผยแพร่</th><th>สถานะ</th><th></th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={10} className={s.empty}>ไม่พบบทความ</td></tr>}
            {rows.map((a) => (
              <tr key={a.id}>
                <td>
                  <div className={s.row} style={{ flexWrap: "nowrap" }}>
                    <Cover color={a.cover} label={a.title} />
                    <div>
                      <Link className={s.link} href={`${A}/articles/${a.id}`}>{a.title}</Link>
                      <div className={s.tiny}>{a.author} · อ่าน {a.readMinutes} นาที</div>
                    </div>
                  </div>
                </td>
                <td>{categories.find((c) => c.id === a.categoryId)?.name}</td>
                <td className={s.right}>{a.price > 0 ? baht(a.price) : <Badge tone="success">ฟรี</Badge>}</td>
                <td className={s.center}>{a.creditType === "none" ? "—" : <Badge tone={a.creditType === "CPE" ? "brand" : "info"}>{a.credits} {a.creditType}</Badge>}</td>
                <td className={s.center}>{a.test ? `${a.test.questions.length} ข้อ` : "—"}</td>
                <td className={s.center}>{num(a.views)}</td>
                <td className={s.center}>{a.testTakers ? `${num(a.passed)} / ${num(a.testTakers)}` : "—"}</td>
                <td>{dateTh(a.publishedAt)}</td>
                <td><Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge></td>
                <td className={s.right}><Link className={`${s.ghost} ${s.small}`} href={`${A}/articles/${a.id}`}><BookOpen size={14} /> แก้ไข</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
