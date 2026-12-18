"use client";

import Link from "next/link";
import { ArrowRight, Award, CalendarClock, PlayCircle } from "lucide-react";
import styles from "./PopularCourses.module.css";
import s from "../academy.module.css";
import { courseCover } from "../academy";
import { dateTh } from "@/lib/format";
import type { Course, Enrollment } from "@/lib/mock/types";

/** การ์ดคอร์สของฉัน — หน้าตาเดียวกับการ์ด "คอร์สเรียนยอดนิยม" ของ pharmacy-web + แถบความคืบหน้า */
export default function MyCourseCard({ course, enrollment, categoryName, categoryColor }: { course: Course; enrollment: Enrollment; categoryName?: string; categoryColor?: string }) {
  const done = enrollment.completed;
  return (
    <Link href={done ? `/learning/${course.id}` : `/learning/${course.id}/learn`} className={styles.card}>
      <div className={styles.imageWrapper}>
        <img src={courseCover(course.id)} alt={course.title} className={styles.image} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div className={styles.badge} style={{ backgroundColor: done ? "#1f7a45" : categoryColor || "#737300" }}>
          {done ? "เรียนจบแล้ว" : categoryName || "ทั่วไป"}
        </div>
        {enrollment.source === "manual" && (
          <div className={styles.badge} style={{ left: "auto", right: "1rem", backgroundColor: "rgba(59,107,154,0.92)" }}>ได้รับสิทธิ์จากสภาฯ</div>
        )}
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{course.title}</h3>
        <div className={s.between} style={{ marginBottom: 6 }}>
          <span style={{ fontSize: "0.85rem", color: "#6b7280" }}>{done ? `จบเมื่อ ${dateTh(enrollment.completedAt)}` : "ความคืบหน้า"}</span>
          <b style={{ color: "#737300" }}>{enrollment.progress}%</b>
        </div>
        <div className={s.progress}><div style={{ width: `${enrollment.progress}%` }} /></div>
        <div className={styles.meta} style={{ marginTop: "1rem" }}>
          <div className={styles.metaItem}>
            <CalendarClock size={16} />
            <span>เรียนได้ถึง {dateTh(enrollment.accessUntil ?? course.endAt)}</span>
          </div>
          {course.creditType === "CPE" && (
            <div className={styles.metaItem}>
              <Award size={16} />
              <span>{course.credits} CPE</span>
            </div>
          )}
        </div>
        <div className={styles.footer}>
          <div className={styles.enrollBtn}>
            {done ? <Award size={16} /> : <PlayCircle size={16} />}
            <span>{done ? "ดูคอร์ส / ใบประกาศ" : enrollment.progress ? "เรียนต่อ" : "เริ่มเรียน"}</span>
            <ArrowRight size={16} className={styles.arrow} />
          </div>
        </div>
      </div>
    </Link>
  );
}
