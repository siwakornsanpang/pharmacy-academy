"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, Link2, Video } from "lucide-react";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { isVisible, toAcademyCourse } from "./academy";
import s from "./academy.module.css";
import type { LessonType } from "@/lib/mock/types";

/** เมนูย่อยของ Academy (ใต้แบนเนอร์) */
export function AcademySubnav() {
  const pathname = usePathname();
  const links = [
    { href: "/learning", label: "หน้าแรก Academy", exact: true },
    { href: "/learning/courses", label: "คอร์สทั้งหมด" },
    { href: "/learning/mine", label: "การเรียนของฉัน" },
  ];
  return (
    <nav className={s.subnav}>
      <div className={`${s.container} ${s.subnavInner}`}>
        {links.map((l) => {
          const on = l.exact ? pathname === l.href : pathname.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={`${s.subnavLink} ${on ? s.subnavActive : ""}`}>
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** คอร์สที่เผยแพร่ แปลงเป็นรูปแบบของ pharmacy-web */
export function useAcademyCourses() {
  const [courses] = useStore("courses");
  const [categories] = useStore("categories");
  const [videos] = useStore("videos");
  return useMemo(() => courses.filter(isVisible).map((c) => toAcademyCourse(c, categories, videos)), [courses, categories, videos]);
}

export function LessonTypeIcon({ type, size = 18 }: { type?: LessonType; size?: number }) {
  if (type === "article") return <FileText size={size} />;
  if (type === "link") return <Link2 size={size} />;
  if (type === "video" || !type) return <Video size={size} />;
  return <BookOpen size={size} />;
}

export const LESSON_TYPE_LABEL = { video: "วิดีโอ", article: "บทความ", link: "ลิงก์ / คลาสสด" } as const;

export const baht = (n: number) => `฿${n.toLocaleString("th-TH")}`;
