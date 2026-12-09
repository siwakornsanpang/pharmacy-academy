"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import type { Course, CreditType } from "@/lib/mock/types";
import { Badge, Card, Cover, Field, Segment, s } from "./ui";
import { useStore, newId } from "@/lib/store";
import { baht, dateTh, duration, toDateInput } from "@/lib/format";
import { infoList, toast } from "@/lib/alert";
import { coursePublishBlockers } from "@/lib/rules";
import { ActivityCodesEditor, codesText } from "./activity-codes";

const A = "/backoffice/module/academy";
const STEPS = ["ข้อมูลพื้นฐานของคอร์ส", "ราคา / CPE / วิดีโอตัวอย่าง", "การตั้งค่าเปิดเรียน", "ตรวจสอบก่อนบันทึก"];
const COVERS = ["#737300", "#2f7d5b", "#3b6b9a", "#8a5a2b", "#7a4f9a", "#9b3b3b", "#555b38"];
const LEVEL_LABEL = { ALL: "ทุกระดับ", BEGINNER: "พื้นฐาน", INTERMEDIATE: "ปานกลาง", ADVANCED: "ขั้นสูง" } as const;

export function emptyCourse(): Course {
  const now = new Date().toISOString();
  return {
    id: newId("course"),
    title: "",
    summary: "",
    details: "",
    categoryId: "",
    subcategoryId: null,
    tags: [],
    instructor: "",
    language: "ไทย",
    level: "ALL",
    price: 0,
    creditType: "CPE",
    credits: 1,
    activityCodes: [],
    previewVideoId: null,
    maxStudents: null,
    enrollDeadline: null,
    endAt: null,
    hasCertificate: true,
    status: "draft",
    cover: COVERS[0],
    enrollments: 0,
    completions: 0,
    rating: 0,
    revenue: 0,
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
    lessons: [],
    exam: null,
  };
}

export function CourseForm({ initial, isNew }: { initial: Course; isNew: boolean }) {
  const router = useRouter();
  const [, setCourses] = useStore("courses");
  const [categories] = useStore("categories");
  const [tags] = useStore("tags");
  const [videos] = useStore("videos");
  const [cpeSettings] = useStore("cpeSettings");
  const [certTemplates] = useStore("certificateTemplates");
  const [c, setC] = useState<Course>(initial);
  const [step, setStep] = useState(0);
  const set = <K extends keyof Course>(k: K, v: Course[K]) => setC((p) => ({ ...p, [k]: v }));

  const cat = categories.find((x) => x.id === c.categoryId);
  const preview = videos.find((v) => v.id === c.previewVideoId);

  const validate = (i: number) => {
    if (i === 0 && (!c.title.trim() || !c.categoryId)) return "กรุณากรอกชื่อคอร์สและเลือกหมวดหมู่";
    if (i === 1 && c.price < 0) return "ราคาไม่ถูกต้อง";
    if (i === 1 && c.creditType !== "none" && c.credits <= 0) return "กรุณาระบุจำนวนหน่วยกิต";
    return null;
  };
  const next = () => {
    const err = validate(step);
    if (err) return toast(err, "warning");
    setStep((v) => Math.min(3, v + 1));
  };
  const save = () => {
    const err = validate(0) || validate(1);
    if (err) return toast(err, "warning");
    if (c.status === "published") {
      const blockers = coursePublishBlockers(c, videos, cpeSettings);
      if (blockers.length)
        return initial.status === "published"
          ? infoList("คอร์สนี้เผยแพร่อยู่ บันทึกแบบนี้ไม่ได้", blockers, "แก้ให้ครบ หรือเปลี่ยนสถานะเป็นฉบับร่างก่อนบันทึก")
          : infoList("ยังเผยแพร่ไม่ได้", blockers, "บันทึกเป็นฉบับร่างก่อน แล้วเผยแพร่จากหน้าคอร์สเมื่อพร้อม");
    }
    const saved = { ...c, updatedAt: new Date().toISOString(), publishedAt: c.status === "published" ? c.publishedAt ?? new Date().toISOString() : c.publishedAt };
    setCourses((list) => (isNew ? [saved, ...list] : list.map((x) => (x.id === saved.id ? saved : x))));
    toast(isNew ? "สร้างโครงคอร์สแล้ว — เพิ่มบทเรียนต่อได้เลย" : "บันทึกการแก้ไขแล้ว");
    router.push(`${A}/courses/${saved.id}${isNew ? "?tab=lessons" : ""}`);
  };

  return (
    <>
      <div className={s.stepper}>
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            className={`${s.step} ${i === step ? s.stepOn : ""} ${i < step ? s.stepDone : ""}`}
            onClick={() => (i < step || !isNew ? setStep(i) : undefined)}
            style={{ cursor: i < step || !isNew ? "pointer" : "default", textAlign: "left", font: "inherit" }}
          >
            <span className={s.stepNum}>{i < step ? <Check size={15} /> : i + 1}</span>
            {label}
          </button>
        ))}
      </div>

      {step === 0 && (
        <Card title="ข้อมูลพื้นฐานของคอร์ส" sub="ชื่อ คำอธิบาย หมวดหมู่ และผู้สอน">
          <div className={s.stack}>
            <Field label="ชื่อคอร์ส *">
              <input value={c.title} onChange={(e) => set("title", e.target.value)} placeholder="เช่น การดูแลผู้ป่วยเบาหวานสำหรับเภสัชกร" />
            </Field>
            <Field label="คำอธิบายสั้น">
              <input value={c.summary} onChange={(e) => set("summary", e.target.value)} placeholder="แสดงบนการ์ดคอร์ส" />
            </Field>
            <Field label="รายละเอียดคอร์ส / วัตถุประสงค์การเรียนรู้">
              <textarea value={c.details} onChange={(e) => set("details", e.target.value)} style={{ minHeight: 130 }} />
            </Field>
            <div className={s.grid2}>
              <Field label="หมวดหมู่หลัก *">
                <select value={c.categoryId} onChange={(e) => setC({ ...c, categoryId: e.target.value, subcategoryId: null })}>
                  <option value="">— เลือกหมวดหมู่ —</option>
                  {categories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </Field>
              <Field label="หมวดหมู่ย่อย">
                <select value={c.subcategoryId ?? ""} onChange={(e) => set("subcategoryId", e.target.value || null)} disabled={!cat?.subcategories.length}>
                  <option value="">— ไม่ระบุ —</option>
                  {cat?.subcategories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </Field>
              <Field label="ผู้สอน / วิทยากร">
                <input value={c.instructor} onChange={(e) => set("instructor", e.target.value)} />
              </Field>
              <div className={s.grid2}>
                <Field label="ภาษา">
                  <select value={c.language} onChange={(e) => set("language", e.target.value)}>
                    <option>ไทย</option>
                    <option>English</option>
                  </select>
                </Field>
                <Field label="ระดับ">
                  <select value={c.level} onChange={(e) => set("level", e.target.value as Course["level"])}>
                    {Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              </div>
            </div>
            <Field label="แท็ก">
              <div className={s.row}>
                {tags.map((t) => {
                  const on = c.tags.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`${s.badge} ${on ? s.brand : s.mutedBadge}`}
                      style={{ border: on ? "1px solid #737300" : "1px solid transparent", cursor: "pointer" }}
                      onClick={() => set("tags", on ? c.tags.filter((x) => x !== t) : [...c.tags, t])}
                    >
                      {on ? "✓ " : "+ "}
                      {t}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="ภาพปก" hint="(mockup — เลือกสี / ระบบจริงอัปโหลดรูป)">
              <div className={s.row}>
                {COVERS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => set("cover", col)}
                    style={{ width: 54, height: 34, borderRadius: 8, border: c.cover === col ? "3px solid #3f462c" : "1px solid #ddd6bf", background: `linear-gradient(135deg, ${col}, #3f462c)`, cursor: "pointer" }}
                  />
                ))}
              </div>
            </Field>
          </div>
        </Card>
      )}

      {step === 1 && (
        <div className={s.stack}>
          <Card title="ราคาและการเข้าถึง">
            <div className={s.row}>
              <Segment<"free" | "paid">
                value={c.price > 0 ? "paid" : "free"}
                onChange={(v) => set("price", v === "free" ? 0 : c.price || 990)}
                options={[{ id: "free", label: "ฟรี" }, { id: "paid", label: "มีค่าใช้จ่าย" }]}
              />
              {c.price > 0 && (
                <Field label="ราคา (บาท)">
                  <input type="number" min={0} value={c.price} onChange={(e) => set("price", Number(e.target.value))} style={{ width: 160 }} />
                </Field>
              )}
            </div>
          </Card>
          <Card title="หน่วยกิตการศึกษาต่อเนื่อง (CPE)" sub="ผู้เรียนจะได้รับหน่วยกิตเมื่อเรียนจบและสอบผ่าน">
            <div className={s.stack}>
              <Segment<CreditType>
                value={c.creditType}
                onChange={(v) => set("creditType", v)}
                options={[{ id: "CPE", label: "CPE" }, { id: "none", label: "ไม่มีหน่วยกิต" }]}
              />
              {c.creditType !== "none" && (
                <div className={s.grid2}>
                  <Field label={`จำนวน ${c.creditType} Credit`} hint="(ตามที่ ศศภ. รับรอง)">
                    <input type="number" step={0.25} min={0} value={c.credits} onChange={(e) => set("credits", Number(e.target.value))} />
                  </Field>
                  <Field label="รหัสกิจกรรม (Conference Code) รายปี" hint="(ต้องมีของปีปัจจุบันก่อนเผยแพร่)">
                    <ActivityCodesEditor codes={c.activityCodes} onChange={(v) => set("activityCodes", v)} />
                  </Field>
                </div>
              )}
            </div>
          </Card>
          <Card title="วิดีโอตัวอย่าง (Preview)" sub="เลือกจากคลังวิดีโอ — แสดงให้ผู้สนใจดูก่อนซื้อ">
            <div className={s.grid2}>
              <Field label="วิดีโอ">
                <select value={c.previewVideoId ?? ""} onChange={(e) => set("previewVideoId", e.target.value || null)}>
                  <option value="">— ไม่มีวิดีโอตัวอย่าง —</option>
                  {videos.filter((v) => v.status === "READY").map((v) => <option key={v.id} value={v.id}>{v.name} ({duration(v.durationSec)})</option>)}
                </select>
              </Field>
              <div className={s.player} style={{ aspectRatio: "16/7" }}>{preview ? `▶ ${preview.name}` : "ยังไม่ได้เลือกวิดีโอ"}</div>
            </div>
          </Card>
        </div>
      )}

      {step === 2 && (
        <Card title="การตั้งค่าเปิดเรียน">
          <div className={s.stack}>
            <div className={s.grid3}>
              <Field label="จำนวนรับสูงสุด" hint="(เว้นว่าง = ไม่จำกัด)">
                <input type="number" min={0} value={c.maxStudents ?? ""} onChange={(e) => set("maxStudents", e.target.value ? Number(e.target.value) : null)} placeholder="ไม่จำกัด" />
              </Field>
              <Field label="วันปิดรับสมัคร">
                <input type="date" value={toDateInput(c.enrollDeadline)} onChange={(e) => set("enrollDeadline", e.target.value ? new Date(e.target.value).toISOString() : null)} />
              </Field>
              <Field label="วันสิ้นสุดคอร์ส">
                <input type="date" value={toDateInput(c.endAt)} onChange={(e) => set("endAt", e.target.value ? new Date(e.target.value).toISOString() : null)} />
              </Field>
            </div>
            <label className={s.check}>
              <input type="checkbox" checked={c.sequential ?? true} onChange={(e) => set("sequential", e.target.checked)} /> เรียนตามลำดับ (ต้องจบบทก่อนหน้าจึงเปิดบทถัดไป และจบทุกบทจึงทำข้อสอบได้)
            </label>
            <label className={s.check}>
              <input type="checkbox" checked={c.hasCertificate} onChange={(e) => set("hasCertificate", e.target.checked)} /> ออกใบรับรองเมื่อเรียนจบและสอบผ่าน
            </label>
            {c.hasCertificate && (
              <Field label="แม่แบบใบประกาศ" hint="(ออกแบบได้ที่เมนูใบประกาศ)">
                <select value={c.certificateTemplateId ?? ""} onChange={(e) => set("certificateTemplateId", e.target.value || undefined)}>
                  <option value="">ใช้แม่แบบหลัก ({certTemplates.find((t) => t.isDefault)?.name ?? "-"})</option>
                  {certTemplates.filter((t) => !t.isDefault).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </Field>
            )}
            {isNew ? (
              <div className={s.notice}>คอร์สใหม่จะถูกบันทึกเป็น <b>ฉบับร่าง</b> — เผยแพร่ได้หลังเพิ่มบทเรียน (มีวิดีโอทุกบท){c.creditType === "CPE" && " และแบบทดสอบท้ายคอร์ส"}</div>
            ) : (
              <Field label="สถานะการเผยแพร่">
                <Segment<Course["status"]>
                  value={c.status}
                  onChange={(v) => set("status", v)}
                  options={[{ id: "draft", label: "ฉบับร่าง" }, { id: "published", label: "เผยแพร่" }]}
                />
              </Field>
            )}
            <p className={s.tiny}>ผู้เรียนทุกคนเป็นเภสัชกร — ไม่ต้องตั้งค่ากลุ่มผู้เรียน</p>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card title="ตรวจสอบก่อนบันทึก">
          <div className={s.grid21}>
            <dl className={s.kv}>
              <dt>ชื่อคอร์ส</dt><dd className={s.strong}>{c.title || "—"}</dd>
              <dt>หมวดหมู่</dt><dd>{cat?.name ?? "—"} {c.subcategoryId && `/ ${cat?.subcategories.find((x) => x.id === c.subcategoryId)?.name}`}</dd>
              <dt>ผู้สอน</dt><dd>{c.instructor || "—"}</dd>
              <dt>ระดับ / ภาษา</dt><dd>{LEVEL_LABEL[c.level]} · {c.language}</dd>
              <dt>ราคา</dt><dd>{c.price > 0 ? baht(c.price) : "ฟรี"}</dd>
              <dt>หน่วยกิต</dt><dd>{c.creditType === "none" ? "ไม่มี" : `${c.credits} ${c.creditType}`} {c.activityCodes.length > 0 && <div className={`${s.tiny} ${s.mono}`}>{codesText(c.activityCodes)}</div>}</dd>
              <dt>วิดีโอตัวอย่าง</dt><dd>{preview?.name ?? "—"}</dd>
              <dt>จำนวนรับ</dt><dd>{c.maxStudents ?? "ไม่จำกัด"}</dd>
              <dt>ปิดรับสมัคร</dt><dd>{dateTh(c.enrollDeadline)}</dd>
              <dt>สิ้นสุดคอร์ส</dt><dd>{dateTh(c.endAt)}</dd>
              <dt>ใบรับรอง</dt><dd>{c.hasCertificate ? "มี" : "ไม่มี"}</dd>
              <dt>สถานะ</dt><dd><Badge tone={c.status === "published" ? "success" : "warning"}>{c.status === "published" ? "เผยแพร่" : "ฉบับร่าง"}</Badge></dd>
            </dl>
            <div className={s.stack}>
              <Cover color={c.cover} label={c.title || "ชื่อคอร์ส"} size="lg" />
              {isNew && <div className={s.notice}>ขั้นถัดไป: เพิ่ม <b>บทเรียน</b> (วิดีโอ + คำถามระหว่างวิดีโอ + คำถามท้ายบท) และ <b>แบบทดสอบท้ายคอร์ส</b> ในหน้ารายละเอียดคอร์ส</div>}
            </div>
          </div>
        </Card>
      )}

      <div className={s.between}>
        <button className={s.ghost} type="button" onClick={() => (step === 0 ? router.back() : setStep(step - 1))}>
          <ArrowLeft size={16} /> {step === 0 ? "ยกเลิก" : "ย้อนกลับ"}
        </button>
        <div className={s.actions}>
          {!isNew && step < 3 && (
            <button className={s.outline} type="button" onClick={save}><Save size={16} /> บันทึก</button>
          )}
          {step < 3 ? (
            <button className={s.primary} type="button" onClick={next}>ถัดไป <ArrowRight size={16} /></button>
          ) : (
            <button className={s.primary} type="button" onClick={save}><Save size={16} /> {isNew ? "สร้างโครงคอร์ส" : "บันทึกการแก้ไข"}</button>
          )}
        </div>
      </div>
    </>
  );
}
