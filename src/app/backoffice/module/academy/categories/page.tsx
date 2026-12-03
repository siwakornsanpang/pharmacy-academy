"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { Category } from "@/lib/mock/types";
import { Card, Field, Modal, Page, PageHeader, s } from "@/components/ui";
import { useStore, newId } from "@/lib/store";
import { confirmDialog, info, promptText, toast } from "@/lib/alert";

const COLORS = ["#737300", "#2f7d5b", "#3b6b9a", "#8a5a2b", "#7a4f9a", "#9b3b3b", "#4f7a3a"];

export default function CategoriesPage() {
  const [categories, setCategories] = useStore("categories");
  const [courses] = useStore("courses");
  const [articles] = useStore("articles");
  const [tags, setTags] = useStore("tags");
  const [editing, setEditing] = useState<Category | null>(null);
  const [isNew, setIsNew] = useState(false);

  const remove = async (c: Category) => {
    const used = courses.filter((x) => x.categoryId === c.id).length + articles.filter((x) => x.categoryId === c.id).length;
    if (used > 0) return info("ลบไม่ได้", `หมวดหมู่นี้มีคอร์ส/บทความใช้อยู่ ${used} รายการ กรุณาย้ายหมวดก่อน`);
    if (!(await confirmDialog(`ลบหมวดหมู่ "${c.name}"?`, undefined, true))) return;
    setCategories((l) => l.filter((x) => x.id !== c.id));
    toast("ลบหมวดหมู่แล้ว");
  };

  const addTag = async () => {
    const t = await promptText("เพิ่มแท็ก", "เช่น โรคหืด");
    if (!t?.trim()) return;
    if (tags.includes(t.trim())) return toast("มีแท็กนี้แล้ว", "warning");
    setTags((l) => [...l, t.trim()]);
  };

  return (
    <Page>
      <PageHeader
        title="หมวดหมู่และแท็ก"
        subtitle="จัดโครงสร้างคอร์สและบทความ — ใช้ร่วมกันทั้งสองประเภท"
        crumbs={[{ label: "หมวดหมู่และแท็ก" }]}
        actions={
          <button
            className={s.primary}
            type="button"
            onClick={() => {
              setIsNew(true);
              setEditing({ id: newId("cat"), name: "", description: "", color: COLORS[0], subcategories: [] });
            }}
          >
            <Plus size={16} /> เพิ่มหมวดหมู่
          </button>
        }
      />

      <div className={s.tableWrap} style={{ marginBottom: "1.2rem" }}>
        <table className={s.table}>
          <thead>
            <tr><th>หมวดหมู่</th><th>หมวดหมู่ย่อย</th><th className={s.center}>คอร์ส</th><th className={s.center}>บทความ</th><th></th></tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className={s.row} style={{ flexWrap: "nowrap" }}>
                    <span style={{ width: 12, height: 12, borderRadius: 999, background: c.color, flex: "0 0 auto" }} />
                    <div>
                      <div className={s.strong}>{c.name}</div>
                      <div className={s.tiny}>{c.description}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div className={s.row}>
                    {c.subcategories.length === 0 && <span className={s.tiny}>—</span>}
                    {c.subcategories.map((sc) => <span key={sc.id} className={s.chip}>{sc.name}</span>)}
                  </div>
                </td>
                <td className={s.center}>{courses.filter((x) => x.categoryId === c.id).length}</td>
                <td className={s.center}>{articles.filter((x) => x.categoryId === c.id).length}</td>
                <td className={s.right}>
                  <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                    <button className={s.iconBtn} type="button" onClick={() => { setIsNew(false); setEditing(c); }} title="แก้ไข"><Pencil size={16} /></button>
                    <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => remove(c)} title="ลบ"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Card title="แท็ก" sub="ใช้ติดคอร์สและบทความเพื่อช่วยค้นหา" actions={<button className={`${s.ghost} ${s.small}`} type="button" onClick={addTag}><Plus size={14} /> เพิ่มแท็ก</button>}>
        <div className={s.row}>
          {tags.map((t) => {
            const used = courses.filter((c) => c.tags.includes(t)).length + articles.filter((a) => a.tags.includes(t)).length;
            return (
              <span key={t} className={s.chip}>
                #{t} <span className={s.tiny}>({used})</span>
                <button type="button" onClick={async () => (await confirmDialog(`ลบแท็ก #${t}?`, undefined, true)) && setTags((l) => l.filter((x) => x !== t))}>
                  <X size={12} />
                </button>
              </span>
            );
          })}
        </div>
      </Card>

      {editing && (
        <CategoryModal
          initial={editing}
          isNew={isNew}
          onClose={() => setEditing(null)}
          onSave={(c) => {
            setCategories((l) => (isNew ? [...l, c] : l.map((x) => (x.id === c.id ? c : x))));
            setEditing(null);
            toast("บันทึกหมวดหมู่แล้ว");
          }}
        />
      )}
    </Page>
  );
}

function CategoryModal({ initial, isNew, onClose, onSave }: { initial: Category; isNew: boolean; onClose: () => void; onSave: (c: Category) => void }) {
  const [c, setC] = useState(initial);
  const [sub, setSub] = useState("");
  return (
    <Modal
      title={isNew ? "เพิ่มหมวดหมู่" : "แก้ไขหมวดหมู่"}
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={() => (c.name.trim() ? onSave(c) : toast("กรุณากรอกชื่อหมวดหมู่", "warning"))}>บันทึก</button>
        </>
      }
    >
      <div className={s.stack}>
        <Field label="ชื่อหมวดหมู่ *"><input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
        <Field label="คำอธิบาย"><input value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} /></Field>
        <Field label="สีประจำหมวด">
          <div className={s.row}>
            {COLORS.map((col) => (
              <button key={col} type="button" onClick={() => setC({ ...c, color: col })} style={{ width: 28, height: 28, borderRadius: 999, background: col, border: c.color === col ? "3px solid #3f462c" : "2px solid white", boxShadow: "0 0 0 1px #ddd6bf", cursor: "pointer" }} />
            ))}
          </div>
        </Field>
        <Field label="หมวดหมู่ย่อย">
          <div className={s.stack}>
            <div className={s.row}>
              {c.subcategories.map((sc) => (
                <span key={sc.id} className={s.chip}>
                  {sc.name}
                  <button type="button" onClick={() => setC({ ...c, subcategories: c.subcategories.filter((x) => x.id !== sc.id) })}><X size={12} /></button>
                </span>
              ))}
            </div>
            <div className={s.row} style={{ flexWrap: "nowrap" }}>
              <input className={s.input} value={sub} onChange={(e) => setSub(e.target.value)} placeholder="ชื่อหมวดหมู่ย่อย" />
              <button
                className={s.ghost}
                type="button"
                onClick={() => {
                  if (!sub.trim()) return;
                  setC({ ...c, subcategories: [...c.subcategories, { id: newId("sub"), name: sub.trim() }] });
                  setSub("");
                }}
              >
                เพิ่ม
              </button>
            </div>
          </div>
        </Field>
      </div>
    </Modal>
  );
}
