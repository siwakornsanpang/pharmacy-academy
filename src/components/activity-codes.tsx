"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ActivityCode } from "@/lib/mock/types";
import { Badge, s } from "./ui";

/**
 * รหัสกิจกรรม (Conference Code) รายปี — ศศภ. ออกรหัสพร้อมปีกำกับ
 * คอร์สที่เปิดต่อเนื่องหลายปีต้องมีรหัสของแต่ละปี เพื่อใช้ส่งรายงานหน่วยกิตของปีนั้น
 */
export function ActivityCodesEditor({ codes, onChange }: { codes: ActivityCode[]; onChange: (c: ActivityCode[]) => void }) {
  const thisYear = new Date().getFullYear();
  const sorted = [...codes].sort((a, b) => b.year - a.year);
  const nextYearToAdd = Math.max(thisYear, ...codes.map((c) => c.year + 1));
  const update = (year: number, patch: Partial<ActivityCode>) => onChange(codes.map((c) => (c.year === year ? { ...c, ...patch } : c)));

  return (
    <div className={s.stack}>
      {sorted.length === 0 && <div className={s.notice}>ยังไม่มีรหัสกิจกรรม — ต้องมีรหัสของปี {thisYear + 543} ก่อนเผยแพร่</div>}
      {sorted.map((c) => (
        <div key={c.year} className={s.row} style={{ flexWrap: "nowrap" }}>
          <span className={s.strong} style={{ width: 82 }}>ปี {c.year + 543}</span>
          <input
            className={`${s.input} ${s.mono}`}
            value={c.code}
            onChange={(e) => update(c.year, { code: e.target.value })}
            placeholder={`เช่น 1002-2-000-001-03-${c.year + 543}`}
          />
          {c.year === thisYear && <Badge tone="brand">ปีปัจจุบัน</Badge>}
          {c.year > thisYear && <Badge tone="info">ปีหน้า</Badge>}
          {c.year < thisYear && <Badge tone="muted">ปีก่อน</Badge>}
          <button className={`${s.iconBtn} ${s.dangerIcon}`} type="button" onClick={() => onChange(codes.filter((x) => x.year !== c.year))} title="ลบ">
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button className={s.addBar} type="button" onClick={() => onChange([...codes, { year: nextYearToAdd, code: "" }])}>
        <Plus size={16} /> เพิ่มรหัสของปี {nextYearToAdd + 543}
      </button>
      <p className={s.tiny} style={{ margin: 0 }}>
        รหัสที่ได้จากการยื่นขอรับรองกิจกรรมกับ ศศภ. (สภ.46) — หน่วยกิตที่ออกในปีไหนจะรายงานด้วยรหัสของปีนั้น
      </p>
    </div>
  );
}

export function codesText(codes: ActivityCode[]) {
  return [...codes].sort((a, b) => b.year - a.year).map((c) => `${c.year + 543}: ${c.code}`).join(" · ");
}
