"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type { Coupon } from "@/lib/mock/types";
import { Card, Field, Segment, s } from "./ui";
import { useStore, newId } from "@/lib/store";
import { baht, dateTh, toDateInput } from "@/lib/format";
import { toast } from "@/lib/alert";

const A = "/backoffice/module/academy";

export function emptyCoupon(): Coupon {
  const now = new Date();
  const end = new Date(now);
  end.setMonth(end.getMonth() + 1);
  return { id: newId("cp"), code: "", name: "", type: "PERCENT", value: 10, usageLimit: 100, perUserLimit: 1, minOrder: 0, startAt: now.toISOString(), endAt: end.toISOString(), active: true, scope: "all", courseIds: [], categoryIds: [], used: 0 };
}

export function CouponForm({ initial, isNew }: { initial: Coupon; isNew: boolean }) {
  const router = useRouter();
  const [coupons, setCoupons] = useStore("coupons");
  const [courses] = useStore("courses");
  const [categories] = useStore("categories");
  const [c, setC] = useState(initial);
  const set = <K extends keyof Coupon>(k: K, v: Coupon[K]) => setC((p) => ({ ...p, [k]: v }));

  const save = () => {
    if (!c.code.trim()) return toast("กรุณากรอกรหัสคูปอง", "warning");
    if (coupons.some((x) => x.code === c.code && x.id !== c.id)) return toast("รหัสคูปองซ้ำ", "warning");
    if (c.type === "PERCENT" && (c.value <= 0 || c.value > 100)) return toast("เปอร์เซ็นต์ต้องอยู่ระหว่าง 1-100", "warning");
    if (c.scope === "courses" && !c.courseIds.length) return toast("กรุณาเลือกคอร์ส", "warning");
    if (c.scope === "categories" && !c.categoryIds.length) return toast("กรุณาเลือกหมวดหมู่", "warning");
    setCoupons((l) => (isNew ? [c, ...l] : l.map((x) => (x.id === c.id ? c : x))));
    toast("บันทึกคูปองแล้ว");
    router.push(`${A}/payments/coupons`);
  };

  const toggleIn = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  return (
    <div className={s.grid21}>
      <div>
        <Card title="ข้อมูลคูปอง">
          <div className={s.grid2}>
            <Field label="รหัสคูปอง *"><input className={s.mono} value={c.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="เช่น CPE2026" /></Field>
            <Field label="ชื่อ / คำอธิบาย"><input value={c.name} onChange={(e) => set("name", e.target.value)} /></Field>
          </div>
        </Card>
        <Card title="การตั้งค่าส่วนลด">
          <div className={s.stack}>
            <Segment<Coupon["type"]> value={c.type} onChange={(v) => set("type", v)} options={[{ id: "PERCENT", label: "ลดตามเปอร์เซ็นต์" }, { id: "FIXED", label: "ลดเป็นจำนวนเงินตายตัว" }]} />
            <div className={s.grid2}>
              <Field label={c.type === "PERCENT" ? "เปอร์เซ็นต์ (%)" : "จำนวนเงิน (บาท)"}><input type="number" min={0} value={c.value} onChange={(e) => set("value", Number(e.target.value))} /></Field>
              <Field label="ยอดสั่งซื้อขั้นต่ำ (บาท)"><input type="number" min={0} value={c.minOrder} onChange={(e) => set("minOrder", Number(e.target.value))} /></Field>
            </div>
          </div>
        </Card>
        <Card title="ขีดจำกัดการใช้และระยะเวลา">
          <div className={s.grid2}>
            <Field label="จำนวนครั้งทั้งหมด"><input type="number" min={1} value={c.usageLimit} onChange={(e) => set("usageLimit", Number(e.target.value))} /></Field>
            <Field label="จำนวนครั้งต่อคน"><input type="number" min={1} value={c.perUserLimit} onChange={(e) => set("perUserLimit", Number(e.target.value))} /></Field>
            <Field label="วันเริ่ม"><input type="date" value={toDateInput(c.startAt)} onChange={(e) => set("startAt", new Date(e.target.value).toISOString())} /></Field>
            <Field label="วันสิ้นสุด"><input type="date" value={toDateInput(c.endAt)} onChange={(e) => set("endAt", new Date(e.target.value).toISOString())} /></Field>
          </div>
          <label className={s.check} style={{ marginTop: 12 }}><input type="checkbox" checked={c.active} onChange={(e) => set("active", e.target.checked)} /> เปิดใช้งานคูปอง</label>
        </Card>
        <Card title="ขอบเขตการใช้งาน">
          <div className={s.stack}>
            <Segment<Coupon["scope"]> value={c.scope} onChange={(v) => set("scope", v)} options={[{ id: "all", label: "ใช้ได้กับทุกคอร์ส/บทความ" }, { id: "courses", label: "เลือกคอร์ส" }, { id: "categories", label: "เลือกหมวดหมู่" }]} />
            {c.scope === "courses" && (
              <div className={s.stack} style={{ maxHeight: 240, overflow: "auto" }}>
                {courses.filter((x) => x.price > 0 && x.status !== "archived").map((x) => (
                  <label key={x.id} className={s.check}><input type="checkbox" checked={c.courseIds.includes(x.id)} onChange={() => set("courseIds", toggleIn(c.courseIds, x.id))} /> {x.title} <span className={s.tiny}>({baht(x.price)})</span></label>
                ))}
              </div>
            )}
            {c.scope === "categories" && (
              <div className={s.stack}>
                {categories.map((x) => (
                  <label key={x.id} className={s.check}><input type="checkbox" checked={c.categoryIds.includes(x.id)} onChange={() => set("categoryIds", toggleIn(c.categoryIds, x.id))} /> {x.name}</label>
                ))}
              </div>
            )}
          </div>
        </Card>
        <div className={s.between}>
          <button className={s.ghost} type="button" onClick={() => router.back()}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={save}><Save size={16} /> บันทึกคูปอง</button>
        </div>
      </div>
      <div style={{ position: "sticky", top: 90 }}>
        <Card title="ตัวอย่างคูปอง">
          <div className={s.couponPreview}>
            <div style={{ opacity: 0.8, fontSize: "0.8rem" }}>Pharmacy Academy</div>
            <div style={{ fontSize: "2rem", fontWeight: 700 }}>{c.type === "PERCENT" ? `ลด ${c.value}%` : `ลด ${baht(c.value)}`}</div>
            <div style={{ opacity: 0.9 }}>{c.name || "ชื่อคูปอง"}</div>
            <div style={{ marginTop: 12, padding: "0.4rem 0.8rem", border: "1px dashed rgba(255,255,255,0.6)", borderRadius: 8, display: "inline-block", letterSpacing: 2, fontWeight: 600 }}>{c.code || "CODE"}</div>
            <div style={{ marginTop: 10, fontSize: "0.78rem", opacity: 0.85 }}>
              {dateTh(c.startAt)} – {dateTh(c.endAt)} {c.minOrder > 0 && `· ขั้นต่ำ ${baht(c.minOrder)}`}
            </div>
          </div>
          <p className={s.tiny}>
            {c.scope === "all" ? "ใช้ได้กับทุกรายการ" : c.scope === "courses" ? `ใช้ได้กับ ${c.courseIds.length} คอร์ส` : `ใช้ได้กับ ${c.categoryIds.length} หมวดหมู่`} · {c.usageLimit} สิทธิ์ · {c.perUserLimit} ครั้ง/คน
          </p>
        </Card>
      </div>
    </div>
  );
}
