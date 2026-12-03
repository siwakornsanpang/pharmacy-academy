"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bold, Eye, Heading2, Heading3, ImagePlus, Italic, List, ListOrdered, Save, Send, Trash2 } from "lucide-react";
import type { Article, CreditType } from "@/lib/mock/types";
import { Badge, Card, Cover, Field, Modal, Page, PageHeader, Progress, Segment, StatCard, Stats, Tabs, s } from "./ui";
import { QuizEditor } from "./quiz";
import { useStore, newId } from "@/lib/store";
import { baht, dateTh, num, STATUS_LABEL, STATUS_TONE } from "@/lib/format";
import { confirmDialog, infoList, toast } from "@/lib/alert";
import { articlePublishBlockers } from "@/lib/rules";
import { ActivityCodesEditor } from "./activity-codes";
import { BookOpen, CheckCircle2, ClipboardList } from "lucide-react";

const A = "/backoffice/module/academy";
const COVERS = ["#737300", "#2f7d5b", "#3b6b9a", "#8a5a2b", "#7a4f9a", "#9b3b3b", "#4f7a3a"];
type Tab = "content" | "settings" | "test" | "stats";

export function emptyArticle(): Article {
  return {
    id: newId("art"),
    title: "",
    excerpt: "",
    content: "<p>เริ่มเขียนบทความที่นี่...</p>",
    categoryId: "",
    tags: [],
    author: "",
    cover: COVERS[0],
    status: "draft",
    price: 0,
    creditType: "CPE",
    credits: 1,
    activityCodes: [],
    readMinutes: 5,
    views: 0,
    testTakers: 0,
    passed: 0,
    createdAt: new Date().toISOString(),
    publishedAt: null,
    test: { passPercent: 80, maxAttempts: null, timeLimitMinutes: null, questions: [] },
  };
}

export function ArticleEditor({ initial, isNew }: { initial: Article; isNew: boolean }) {
  const router = useRouter();
  const [, setArticles] = useStore("articles");
  const [categories] = useStore("categories");
  const [tags] = useStore("tags");
  const [cpeSettings] = useStore("cpeSettings");
  const [courses] = useStore("courses");
  const [enrollments] = useStore("enrollments");
  const [pharmacists] = useStore("pharmacists");
  const [a, setA] = useState<Article>(initial);
  const [tab, setTab] = useState<Tab>("content");
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof Article>(k: K, v: Article[K]) => {
    setA((p) => ({ ...p, [k]: v }));
    setDirty(true);
  };

  useEffect(() => {
    if (editorRef.current && tab === "content") editorRef.current.innerHTML = a.content;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const exec = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
    set("content", editorRef.current?.innerHTML ?? "");
  };

  const save = (status?: Article["status"]) => {
    if (!a.title.trim() || !a.categoryId) {
      setTab("content");
      return toast("กรุณากรอกชื่อบทความและเลือกหมวดหมู่", "warning");
    }
    if ((status ?? a.status) === "published") {
      const blockers = articlePublishBlockers(a, cpeSettings);
      if (blockers.length) return infoList(status ? "ยังเผยแพร่ไม่ได้" : "บทความนี้เผยแพร่อยู่ บันทึกแบบนี้ไม่ได้", blockers, status ? "แก้ให้ครบแล้วกดเผยแพร่อีกครั้ง" : "ถ้าต้องการแก้ ให้ยกเลิกเผยแพร่ก่อน");
    }
    const saved: Article = { ...a, status: status ?? a.status, publishedAt: status === "published" ? a.publishedAt ?? new Date().toISOString() : a.publishedAt };
    setArticles((l) => (isNew ? [saved, ...l] : l.map((x) => (x.id === saved.id ? saved : x))));
    setA(saved);
    setDirty(false);
    toast(status === "published" ? "เผยแพร่บทความแล้ว" : "บันทึกแล้ว");
    if (isNew) router.replace(`${A}/articles/${saved.id}`);
  };

  const remove = async () => {
    const usedIn = courses.filter((c) => c.lessons.some((l) => l.articleId === a.id));
    if (usedIn.length) return infoList("ลบไม่ได้ บทความนี้ถูกใช้เป็นบทเรียนในคอร์ส", usedIn.map((c) => c.title), "นำออกจากบทเรียนก่อน หรือกด “คัดลอกมาแก้เอง” ในบทเรียนนั้น");
    if (a.views > 0) {
      if (await confirmDialog("บทความนี้มีผู้อ่านแล้ว ลบถาวรไม่ได้", "ต้องการย้ายไปเก็บถาวรแทนหรือไม่?", true)) save("archived");
      return;
    }
    if (!(await confirmDialog("ลบบทความนี้?", undefined, true))) return;
    setArticles((l) => l.filter((x) => x.id !== a.id));
    router.push(`${A}/articles`);
  };

  const readers = enrollments.filter((e) => e.kind === "article" && e.refId === a.id);
  const passRate = a.testTakers ? Math.round((a.passed / a.testTakers) * 100) : 0;

  return (
    <Page wide>
      <PageHeader
        title={isNew ? "เขียนบทความ" : a.title || "แก้ไขบทความ"}
        subtitle={isNew ? "เขียนบทความ ตั้งค่าหน่วยกิต และแนบแบบทดสอบท้ายบทความ" : undefined}
        crumbs={[{ label: "บทความ", href: `${A}/articles` }, { label: isNew ? "เขียนบทความ" : "แก้ไข" }]}
        actions={
          <>
            {!isNew && <Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge>}
            {dirty && <span className={s.tiny}>● ยังไม่ได้บันทึก</span>}
            <button className={s.ghost} type="button" onClick={() => setPreview(true)}><Eye size={16} /> พรีวิว</button>
            <button className={s.outline} type="button" onClick={() => save()}><Save size={16} /> บันทึก{a.status === "draft" ? "ฉบับร่าง" : ""}</button>
            {a.status !== "published" && <button className={s.primary} type="button" onClick={() => save("published")}><Send size={16} /> เผยแพร่</button>}
            {a.status === "published" && <button className={s.ghost} type="button" onClick={() => save("draft")}>ยกเลิกเผยแพร่</button>}
            {!isNew && <button className={s.danger} type="button" onClick={remove}><Trash2 size={16} /></button>}
          </>
        }
      />

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "content", label: "เนื้อหา" },
          { id: "settings", label: "ราคาและหน่วยกิต" },
          { id: "test", label: `แบบทดสอบ${a.test ? ` (${a.test.questions.length})` : ""}` },
          ...(!isNew ? [{ id: "stats" as Tab, label: "สถิติผู้อ่าน" }] : []),
        ]}
      />

      {tab === "content" && (
        <div className={s.grid21}>
          <Card>
            <div className={s.stack}>
              <Field label="ชื่อบทความ *"><input value={a.title} onChange={(e) => set("title", e.target.value)} placeholder="หัวข้อบทความ" style={{ fontSize: "1.1rem" }} /></Field>
              <Field label="คำโปรย"><textarea value={a.excerpt} onChange={(e) => set("excerpt", e.target.value)} style={{ minHeight: 60 }} /></Field>
              <div>
                <div className={s.editorToolbar}>
                  <button type="button" onClick={() => exec("formatBlock", "<h2>")} title="หัวข้อ"><Heading2 size={16} /></button>
                  <button type="button" onClick={() => exec("formatBlock", "<h3>")} title="หัวข้อย่อย"><Heading3 size={16} /></button>
                  <button type="button" onClick={() => exec("formatBlock", "<p>")} title="ย่อหน้า">¶</button>
                  <button type="button" onClick={() => exec("bold")} title="ตัวหนา"><Bold size={16} /></button>
                  <button type="button" onClick={() => exec("italic")} title="ตัวเอียง"><Italic size={16} /></button>
                  <button type="button" onClick={() => exec("insertUnorderedList")} title="รายการ"><List size={16} /></button>
                  <button type="button" onClick={() => exec("insertOrderedList")} title="รายการตัวเลข"><ListOrdered size={16} /></button>
                  <button type="button" onClick={() => toast("แทรกรูปภาพ (mockup)", "info")} title="แทรกรูป"><ImagePlus size={16} /></button>
                </div>
                <div
                  ref={editorRef}
                  className={`${s.editorArea} ${s.articleBody}`}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) => set("content", (e.target as HTMLDivElement).innerHTML)}
                />
              </div>
            </div>
          </Card>
          <div>
            <Card title="ภาพปก">
              <Cover color={a.cover} label={a.title || "ภาพปกบทความ"} size="lg" />
              <div className={s.row} style={{ marginTop: 10 }}>
                {COVERS.map((col) => (
                  <button key={col} type="button" onClick={() => set("cover", col)} style={{ width: 30, height: 22, borderRadius: 6, border: a.cover === col ? "3px solid #3f462c" : "1px solid #ddd6bf", background: col, cursor: "pointer" }} />
                ))}
              </div>
            </Card>
            <Card title="การจัดหมวด">
              <div className={s.stack}>
                <Field label="หมวดหมู่ *">
                  <select value={a.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                    <option value="">— เลือกหมวดหมู่ —</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
                <Field label="ผู้เขียน"><input value={a.author} onChange={(e) => set("author", e.target.value)} /></Field>
                <Field label="เวลาอ่านโดยประมาณ (นาที)"><input type="number" min={1} value={a.readMinutes} onChange={(e) => set("readMinutes", Number(e.target.value))} /></Field>
                <Field label="แท็ก">
                  <div className={s.row}>
                    {tags.map((t) => {
                      const on = a.tags.includes(t);
                      return (
                        <button key={t} type="button" className={`${s.badge} ${on ? s.brand : s.mutedBadge}`} style={{ border: on ? "1px solid #737300" : "1px solid transparent", cursor: "pointer" }} onClick={() => set("tags", on ? a.tags.filter((x) => x !== t) : [...a.tags, t])}>
                          {on ? "✓ " : "+ "}{t}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "settings" && (
        <div className={s.grid2}>
          <Card title="ราคา">
            <div className={s.row}>
              <Segment<"free" | "paid"> value={a.price > 0 ? "paid" : "free"} onChange={(v) => set("price", v === "free" ? 0 : a.price || 150)} options={[{ id: "free", label: "อ่านฟรี" }, { id: "paid", label: "มีค่าใช้จ่าย" }]} />
              {a.price > 0 && <Field label="ราคา (บาท)"><input type="number" min={0} value={a.price} onChange={(e) => set("price", Number(e.target.value))} style={{ width: 140 }} /></Field>}
            </div>
            <p className={s.tiny} style={{ marginBottom: 0 }}>บทความที่มีค่าใช้จ่าย ผู้อ่านต้องชำระเงินก่อนอ่านและทำแบบทดสอบ</p>
          </Card>
          <Card title="หน่วยกิต CPE" sub="ได้รับเมื่ออ่านจบและทำแบบทดสอบผ่าน">
            <div className={s.stack}>
              <Segment<CreditType> value={a.creditType} onChange={(v) => set("creditType", v)} options={[{ id: "CPE", label: "CPE" }, { id: "none", label: "ไม่มีหน่วยกิต" }]} />
              {a.creditType !== "none" && (
                <div className={s.grid2}>
                  <Field label={`จำนวน ${a.creditType} Credit`}><input type="number" step={0.5} min={0} value={a.credits} onChange={(e) => set("credits", Number(e.target.value))} /></Field>
                  <Field label="รหัสกิจกรรม (Conference Code) รายปี" hint="(ต้องมีของปีปัจจุบันก่อนเผยแพร่)"><ActivityCodesEditor codes={a.activityCodes} onChange={(v) => set("activityCodes", v)} /></Field>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === "test" && (
        <QuizEditor
          title="แบบทดสอบท้ายบทความ"
          sub="ผู้อ่านทำหลังอ่านจบ — ข้อปรนัยตรวจอัตโนมัติ ข้อเขียนเข้าคิวตรวจข้อสอบ"
          quiz={a.test}
          onChange={(t) => set("test", t)}
          showTimeLimit
          emptyAction="สร้างแบบทดสอบท้ายบทความ"
        />
      )}

      {tab === "stats" && (
        <>
          <Stats>
            <StatCard icon={<BookOpen size={22} />} label="ยอดอ่าน" value={num(a.views)} />
            <StatCard icon={<ClipboardList size={22} />} label="ทำแบบทดสอบ" value={num(a.testTakers)} hint={`${a.views ? Math.round((a.testTakers / a.views) * 100) : 0}% ของผู้อ่าน`} />
            <StatCard icon={<CheckCircle2 size={22} />} label="สอบผ่าน" value={num(a.passed)} hint={`อัตราผ่าน ${passRate}%`} />
            <StatCard icon={<BookOpen size={22} />} label="รายได้" value={baht(a.price * a.testTakers)} />
          </Stats>
          <Card title="ผู้อ่านที่ทำแบบทดสอบล่าสุด">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead><tr><th>เภสัชกร</th><th>เลข ภ.</th><th>อ่านเมื่อ</th><th>ผลสอบ</th><th>ใบรับรอง</th></tr></thead>
                <tbody>
                  {readers.length === 0 && <tr><td colSpan={5} className={s.empty}>ยังไม่มีข้อมูล</td></tr>}
                  {readers.map((e) => {
                    const p = pharmacists.find((x) => x.id === e.pharmacistId);
                    return (
                      <tr key={e.id}>
                        <td><Link className={s.link} href={`${A}/pharmacists/${p?.id}`}>{p?.name}</Link></td>
                        <td className={s.mono}>{p?.license}</td>
                        <td>{dateTh(e.completedAt)}</td>
                        <td><Badge tone="success">ผ่าน</Badge></td>
                        <td className={s.mono}>{e.certificateCode ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 12 }}><span className={s.muted}>อัตราผ่าน</span><Progress value={passRate} /></div>
          </Card>
        </>
      )}

      {preview && (
        <Modal title="พรีวิว — มุมมองผู้อ่าน" onClose={() => setPreview(false)} wide>
          <Cover color={a.cover} label={a.title || "ชื่อบทความ"} size="lg" />
          <h2 style={{ margin: "1rem 0 0.3rem", color: "#3f462c" }}>{a.title || "ชื่อบทความ"}</h2>
          <div className={s.row} style={{ marginBottom: 12 }}>
            <span className={s.tiny}>{a.author || "ผู้เขียน"} · อ่าน {a.readMinutes} นาที</span>
            {a.creditType !== "none" && <Badge tone="info">{a.credits} {a.creditType}</Badge>}
            {a.price > 0 && <Badge tone="brand">{baht(a.price)}</Badge>}
          </div>
          <div className={s.articleBody} dangerouslySetInnerHTML={{ __html: a.content }} />
          {a.test && a.test.questions.length > 0 && (
            <div className={s.notice} style={{ marginTop: 16 }}>
              📝 แบบทดสอบท้ายบทความ {a.test.questions.length} ข้อ · ผ่าน {a.test.passPercent}% {a.creditType !== "none" && `→ รับ ${a.credits} ${a.creditType}`}
            </div>
          )}
        </Modal>
      )}
    </Page>
  );
}
