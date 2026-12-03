"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Eye, Film, Pencil, Trash2, Upload } from "lucide-react";
import type { Video } from "@/lib/mock/types";
import { Badge, Field, Modal, Page, PageHeader, StatCard, Stats, s } from "@/components/ui";
import { useStore, newId } from "@/lib/store";
import { dateTh, duration } from "@/lib/format";
import { confirmDialog, info, promptText, toast } from "@/lib/alert";

const A = "/backoffice/module/academy";
const STATUS = {
  READY: { label: "พร้อมใช้งาน", tone: "success" as const },
  PROCESSING: { label: "กำลังประมวลผล", tone: "warning" as const },
  FAILED: { label: "ล้มเหลว", tone: "danger" as const },
};

export default function VideosPage() {
  const [videos, setVideos] = useStore("videos");
  const [courses] = useStore("courses");
  const [categories] = useStore("categories");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [cat, setCat] = useState("");
  const [usage, setUsage] = useState("");
  const [upload, setUpload] = useState(false);
  const [preview, setPreview] = useState<Video | null>(null);

  const usedIn = (v: Video) => {
    const lessonUse = courses.filter((c) => c.lessons.some((l) => l.videoId === v.id));
    const previewUse = courses.filter((c) => c.previewVideoId === v.id);
    return { lessonUse, previewUse, total: lessonUse.length + previewUse.length };
  };

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return videos.filter((v) => {
      const u = usedIn(v).total;
      return (!t || v.name.toLowerCase().includes(t)) && (!status || v.status === status) && (!cat || v.categoryId === cat) && (!usage || (usage === "used" ? u > 0 : u === 0));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videos, courses, q, status, cat, usage]);

  const totalSec = videos.reduce((a, v) => a + v.durationSec, 0);

  const remove = async (v: Video) => {
    if (usedIn(v).total > 0) return info("ลบไม่ได้", "วิดีโอนี้ถูกใช้ในคอร์สอยู่ กรุณานำออกจากบทเรียนก่อน");
    if (!(await confirmDialog(`ลบวิดีโอ "${v.name}"?`, "ไฟล์บน Vimeo จะถูกลบด้วย", true))) return;
    setVideos((l) => l.filter((x) => x.id !== v.id));
    toast("ลบวิดีโอแล้ว");
  };
  const rename = async (v: Video) => {
    const name = await promptText("เปลี่ยนชื่อวิดีโอ", "", v.name);
    if (name?.trim()) setVideos((l) => l.map((x) => (x.id === v.id ? { ...x, name: name.trim() } : x)));
  };

  return (
    <Page wide>
      <PageHeader
        title="คลังวิดีโอ"
        subtitle="อัปโหลดวิดีโอไปยัง Vimeo แล้วเลือกใช้ในบทเรียนหรือเป็นวิดีโอตัวอย่างของคอร์ส"
        crumbs={[{ label: "คลังวิดีโอ" }]}
        actions={<button className={s.primary} type="button" onClick={() => setUpload(true)}><Upload size={16} /> อัปโหลดวิดีโอ</button>}
      />
      <Stats>
        <StatCard icon={<Film size={22} />} label="วิดีโอทั้งหมด" value={videos.length} />
        <StatCard icon={<Clock size={22} />} label="ความยาวรวม" value={`${(totalSec / 3600).toFixed(1)} ชม.`} />
        <StatCard icon={<CheckCircle2 size={22} />} label="พร้อมใช้งาน" value={videos.filter((v) => v.status === "READY").length} />
        <StatCard icon={<AlertTriangle size={22} />} label="ประมวลผล / ล้มเหลว" value={`${videos.filter((v) => v.status === "PROCESSING").length} / ${videos.filter((v) => v.status === "FAILED").length}`} />
        <StatCard icon={<Eye size={22} />} label="ยังไม่ถูกใช้งาน" value={videos.filter((v) => usedIn(v).total === 0).length} />
      </Stats>

      <div className={s.toolbar}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อวิดีโอ" />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">ทุกสถานะ</option>
          <option value="READY">พร้อมใช้งาน</option>
          <option value="PROCESSING">กำลังประมวลผล</option>
          <option value="FAILED">ล้มเหลว</option>
        </select>
        <select value={usage} onChange={(e) => setUsage(e.target.value)}>
          <option value="">การใช้งานทั้งหมด</option>
          <option value="used">ถูกใช้งานแล้ว</option>
          <option value="unused">ยังไม่ถูกใช้งาน</option>
        </select>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>วิดีโอ</th><th>หมวดหมู่</th><th>ใช้ในคอร์ส</th><th className={s.center}>ความยาว</th><th>อัปโหลด</th><th>สถานะ</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className={s.empty}>ไม่พบวิดีโอ</td></tr>}
            {rows.map((v) => {
              const u = usedIn(v);
              return (
                <tr key={v.id}>
                  <td>
                    <div className={s.strong}>{v.name}</div>
                    <div className={s.tiny}>Vimeo #{v.resourceId}</div>
                  </td>
                  <td>{categories.find((c) => c.id === v.categoryId)?.name}</td>
                  <td>
                    {u.total === 0 && <span className={s.tiny}>ยังไม่ถูกใช้</span>}
                    {u.lessonUse.map((c) => <div key={c.id}><Link className={s.link} href={`${A}/courses/${c.id}?tab=lessons`}>{c.title}</Link></div>)}
                    {u.previewUse.length > 0 && <Badge tone="info">วิดีโอตัวอย่าง {u.previewUse.length} คอร์ส</Badge>}
                  </td>
                  <td className={s.center}>{v.durationSec ? duration(v.durationSec) : "—"}</td>
                  <td>{dateTh(v.createdAt)}</td>
                  <td><Badge tone={STATUS[v.status].tone}>{STATUS[v.status].label}</Badge></td>
                  <td className={s.right}>
                    <div className={s.actions} style={{ justifyContent: "flex-end" }}>
                      <button className={s.iconBtn} type="button" onClick={() => setPreview(v)} title="ดูตัวอย่าง" disabled={v.status !== "READY"}><Eye size={16} /></button>
                      <button className={s.iconBtn} type="button" onClick={() => rename(v)} title="เปลี่ยนชื่อ"><Pencil size={16} /></button>
                      <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => remove(v)} title="ลบ"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {preview && (
        <Modal title={preview.name} onClose={() => setPreview(null)} wide>
          <div className={s.player}><div className={s.center}><div style={{ fontSize: "2.4rem" }}>▶</div>Vimeo player #{preview.resourceId} · {duration(preview.durationSec)}</div></div>
        </Modal>
      )}
      {upload && (
        <UploadModal
          onClose={() => setUpload(false)}
          onUpload={(v) => {
            setVideos((l) => [v, ...l]);
            setUpload(false);
            toast("อัปโหลดแล้ว — กำลังประมวลผลบน Vimeo");
            setTimeout(() => setVideos((l) => l.map((x) => (x.id === v.id ? { ...x, status: "READY", durationSec: 1260 } : x))), 4000);
          }}
        />
      )}
    </Page>
  );
}

function UploadModal({ onClose, onUpload }: { onClose: () => void; onUpload: (v: Video) => void }) {
  const [categories] = useStore("categories");
  const [name, setName] = useState("");
  const [cat, setCat] = useState(categories[0]?.id ?? "");
  const [file, setFile] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const start = () => {
    if (!file) return toast("กรุณาเลือกไฟล์วิดีโอ", "warning");
    let p = 0;
    setProgress(0);
    const t = setInterval(() => {
      p += 20;
      setProgress(p);
      if (p >= 100) {
        clearInterval(t);
        onUpload({ id: newId("vid"), name: name || file, categoryId: cat, courseId: null, durationSec: 0, status: "PROCESSING", provider: "VIMEO", resourceId: String(Math.floor(900100000 + Math.random() * 99999)), createdAt: new Date().toISOString() });
      }
    }, 300);
  };

  return (
    <Modal
      title="อัปโหลดวิดีโอ"
      onClose={onClose}
      footer={
        <>
          <button className={s.ghost} type="button" onClick={onClose}>ยกเลิก</button>
          <button className={s.primary} type="button" onClick={start} disabled={progress !== null}>{progress !== null ? `กำลังอัปโหลด ${progress}%` : "เริ่มอัปโหลด"}</button>
        </>
      }
    >
      <div className={s.stack}>
        <label className={s.dropzone}>
          <input type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f.name); if (!name) setName(f.name.replace(/\.[^.]+$/, "")); } }} />
          <Upload size={24} />
          <div>{file ? `ไฟล์: ${file}` : "ลากไฟล์วิดีโอมาวาง หรือคลิกเพื่อเลือก"}</div>
          <div className={s.tiny}>MP4, MOV ขนาดไม่เกิน 5 GB · อัปโหลดแบบ resumable (tus) ไปยัง Vimeo</div>
        </label>
        <Field label="ชื่อวิดีโอ"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="หมวดหมู่">
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        {progress !== null && <div className={s.progress}><div style={{ width: `${progress}%` }} /></div>}
      </div>
    </Modal>
  );
}
