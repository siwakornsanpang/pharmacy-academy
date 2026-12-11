"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import styles from "./courses.module.css";
import LearningBanner from "@/web/learning/LearningBanner";
import CourseCard from "@/web/learning/courses/CourseCard";
import CourseFilters from "@/web/learning/courses/CourseFilters";
import { AcademySubnav, useAcademyCourses } from "@/web/academy-ui";
import { useStore } from "@/lib/store";

function CoursesContent() {
  const searchParams = useSearchParams();
  const [categories] = useStore("categories");
  const courses = useAcademyCourses();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");
  const [price, setPrice] = useState<"all" | "free" | "paid">("all");

  useEffect(() => {
    const cat = searchParams.get("category");
    if (cat) setSelectedCategory(cat);
  }, [searchParams]);

  const rows = courses.filter(
    (c) =>
      (selectedCategory === "ทั้งหมด" || c.categoryName === selectedCategory) &&
      c.title.toLowerCase().includes(searchTerm.trim().toLowerCase()) &&
      (price === "all" || (price === "free" ? c.price === 0 : c.price > 0)),
  );

  return (
    <div className={styles.page}>
      <LearningBanner />
      <AcademySubnav />
      <section className={styles.searchSection}>
        <div className={styles.container}>
          <CourseFilters
            categories={["ทั้งหมด", ...categories.map((c) => c.name)]}
            selectedCategory={selectedCategory}
            searchTerm={searchTerm}
            onCategoryChange={setSelectedCategory}
            onSearchChange={setSearchTerm}
          />
        </div>
      </section>
      <section className={styles.coursesSection}>
        <div className={styles.container}>
          <div className={styles.resultsBar}>
            <div className={styles.resultsCount}>
              พบทั้งหมด <span>{rows.length}</span> รายการ
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {(["all", "free", "paid"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPrice(k)}
                  style={{
                    padding: "0.4rem 0.9rem",
                    borderRadius: 999,
                    border: "1.5px solid " + (price === k ? "#737300" : "#e5e7eb"),
                    background: price === k ? "#737300" : "#fff",
                    color: price === k ? "#fff" : "#4b5563",
                    cursor: "pointer",
                  }}
                >
                  {k === "all" ? "ทั้งหมด" : k === "free" ? "ฟรี" : "มีค่าใช้จ่าย"}
                </button>
              ))}
            </div>
          </div>
          {rows.length > 0 ? (
            <div className={styles.grid}>
              {rows.map((c) => (
                <CourseCard
                  key={c.id}
                  id={c.id}
                  title={c.title}
                  category={c.categoryName}
                  duration={c.durationLabel}
                  cpe={c.cpeLabel}
                  image={c.coverUrl}
                  color={c.categoryColor}
                  format={c.format}
                  price={c.price}
                />
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <Search size={60} color="#e2e8f0" strokeWidth={1.5} />
              <h3 className={styles.emptyTitle}>ไม่พบคอร์สที่ต้องการ</h3>
              <p className={styles.emptySubtitle}>ลองเปลี่ยนคำค้นหาหรือหมวดหมู่ใหม่อีกครั้ง</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense>
      <CoursesContent />
    </Suspense>
  );
}
