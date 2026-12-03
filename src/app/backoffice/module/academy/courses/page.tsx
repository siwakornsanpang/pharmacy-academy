"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Archive, BookOpen, CheckCircle2, FilePen, Pencil, Plus, Users } from "lucide-react";
import { Badge, Cover, Page, PageHeader, StatCard, Stats, s } from "@/components/ui";
import { useStore } from "@/lib/store";
import { baht, dateTh, num, STATUS_LABEL, STATUS_TONE } from "@/lib/format";

const A = "/backoffice/module/academy";

export default function CoursesPage() {
  const [courses] = useStore("courses");
  const [categories] = useStore("categories");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [credit, setCredit] = useState("");

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return courses.filter(
      (c) =>
        (!t || c.title.toLowerCase().includes(t) || c.instructor.toLowerCase().includes(t)) &&
        (!cat || c.categoryId === cat) &&
        (!status || c.status === status) &&
        (!credit || c.creditType === credit),
    );
  }, [courses, q, cat, status, credit]);

  return (
    <Page wide>
      <PageHeader
        title="คอร์สทั้งหมด"
        subtitle="จัดการคอร์สเรียนวิดีโอ บทเรียน และแบบทดสอบ"
        crumbs={[{ label: "คอร์สเรียน" }]}
        actions={<Link className={s.primary} href={`${A}/courses/new`}><Plus size={16} /> สร้างคอร์สใหม่</Link>}
      />
      <Stats>
        <StatCard icon={<BookOpen size={22} />} label="คอร์สทั้งหมด" value={courses.length} />
        <StatCard icon={<CheckCircle2 size={22} />} label="เผยแพร่" value={courses.filter((c) => c.status === "published").length} />
        <StatCard icon={<FilePen size={22} />} label="ฉบับร่าง" value={courses.filter((c) => c.status === "draft").length} />
        <StatCard icon={<Archive size={22} />} label="เก็บถาวร" value={courses.filter((c) => c.status === "archived").length} />
        <StatCard icon={<Users size={22} />} label="ผู้เรียนรวม" value={num(courses.reduce((a, c) => a + c.enrollments, 0))} />
      </Stats>

      <div className={s.toolbar}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อคอร์สหรือผู้สอน" />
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
        <select value={credit} onChange={(e) => setCredit(e.target.value)}>
          <option value="">ทุกประเภทหน่วยกิต</option>
          <option value="CPE">CPE</option>
          <option value="CME">CME</option>
          <option value="none">ไม่มีหน่วยกิต</option>
        </select>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>คอร์ส</th>
              <th>หมวดหมู่</th>
              <th className={s.right}>ราคา</th>
              <th className={s.center}>หน่วยกิต</th>
              <th className={s.center}>บทเรียน</th>
              <th className={s.center}>ผู้เรียน</th>
              <th>อัปเดต</th>
              <th>สถานะ</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className={s.empty}>ไม่พบคอร์ส</td></tr>}
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className={s.row} style={{ flexWrap: "nowrap" }}>
                    <Cover color={c.cover} label={c.title} />
                    <div>
                      <Link className={s.link} href={`${A}/courses/${c.id}`}>{c.title}</Link>
                      <div className={s.tiny}>{c.instructor}</div>
                    </div>
                  </div>
                </td>
                <td>{categories.find((x) => x.id === c.categoryId)?.name}</td>
                <td className={s.right}>{c.price > 0 ? baht(c.price) : <Badge tone="success">ฟรี</Badge>}</td>
                <td className={s.center}>{c.creditType === "none" ? "—" : <Badge tone={c.creditType === "CPE" ? "brand" : "info"}>{c.credits} {c.creditType}</Badge>}</td>
                <td className={s.center}>{c.lessons.length}</td>
                <td className={s.center}>{num(c.enrollments)}</td>
                <td>{dateTh(c.updatedAt)}</td>
                <td><Badge tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge></td>
                <td className={s.right}>
                  <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                    <Link className={`${s.ghost} ${s.small}`} href={`${A}/courses/${c.id}`}>จัดการ</Link>
                    <Link className={s.iconBtn} href={`${A}/courses/${c.id}/edit`} title="แก้ไขข้อมูลคอร์ส"><Pencil size={16} /></Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
