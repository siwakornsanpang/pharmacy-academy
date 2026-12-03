"use client";

import { useEffect, useRef } from "react";
import { Bold, Heading2, Heading3, ImagePlus, Italic, List, ListOrdered } from "lucide-react";
import { s } from "./ui";
import { toast } from "@/lib/alert";

/** ตัวแก้ไขข้อความแบบง่าย (mockup) — ระบบจริงใช้ Quill แบบเดียวกับ backoffice สภา */
export function RichTextEditor({ value, onChange, minHeight = 320, placeholder = "เริ่มพิมพ์เนื้อหาที่นี่..." }: { value: string; onChange: (html: string) => void; minHeight?: number; placeholder?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // ใส่ค่าเริ่มต้นครั้งเดียว (ไม่เขียนทับขณะพิมพ์ เพื่อไม่ให้เคอร์เซอร์กระโดด)
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exec = (cmd: string, arg?: string) => {
    document.execCommand(cmd, false, arg);
    ref.current?.focus();
    onChange(ref.current?.innerHTML ?? "");
  };

  return (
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
        ref={ref}
        className={`${s.editorArea} ${s.articleBody}`}
        style={{ minHeight }}
        data-placeholder={placeholder}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => {
          const el = e.target as HTMLDivElement;
          // ลบ <br> ค้างเมื่อผู้ใช้ลบข้อความหมด เพื่อให้ placeholder กลับมา
          if (!el.textContent?.trim() && !el.querySelector("img")) el.innerHTML = "";
          onChange(el.innerHTML);
        }}
      />
    </div>
  );
}
