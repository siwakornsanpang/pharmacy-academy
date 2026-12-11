"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PlayCircle } from "lucide-react";
import LearningBanner from "@/web/learning/LearningBanner";
import CourseFilters from "@/web/learning/courses/CourseFilters";
import PopularCategories from "@/web/learning/PopularCategories";
import FeaturedCourse from "@/web/learning/FeaturedCourse";
import PopularCourses from "@/web/learning/PopularCourses";
import ExperiencedInstructors from "@/web/learning/ExperiencedInstructors";
import LearningStats from "@/web/learning/LearningStats";
import LearnerReviews from "@/web/learning/LearnerReviews";
import styles from "@/web/learning/learning.module.css";
import s from "@/web/academy.module.css";
import { AcademySubnav, useAcademyCourses } from "@/web/academy-ui";
import { MOCK_REVIEWS, coverSvg, isVisible, toCategories, toInstructors } from "@/web/academy";
import { useStore } from "@/lib/store";
import { useAuth } from "@/web/member";

export default function LearningPage() {
  const { member } = useAuth();
  const [courses] = useStore("courses");
  const [categories] = useStore("categories");
  const [enrollments] = useStore("enrollments");
  const [pharmacists] = useStore("pharmacists");
  const academyCourses = useAcademyCourses();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");

  const cats = useMemo(() => toCategories(categories, courses), [categories, courses]);
  const featured = useMemo(() => {
    const ids = courses.filter((c) => isVisible(c)).sort((a, b) => b.rating - a.rating).slice(0, 3).map((c) => c.id);
    return academyCourses.filter((c) => ids.includes(c.id));
  }, [courses, academyCourses]);
  const visible = academyCourses.filter(
    (c) => (selectedCategory === "ทั้งหมด" || c.categoryName === selectedCategory) && c.title.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  );

  // เรียนต่อจากที่ค้างไว้: คอร์สล่าสุดที่ยังไม่จบ
  const mine = enrollments
    .filter((e) => e.pharmacistId === member?.id && e.kind === "course" && !e.completed && !e.revokedAt)
    .sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt))[0];
  const mineCourse = mine ? courses.find((c) => c.id === mine.refId) : null;

  return (
    <div className={styles.page}>
      <LearningBanner />
      <AcademySubnav />

      {mine && mineCourse && (
        <div className={styles.container} style={{ marginTop: "2rem" }}>
          <div className={`${s.card} ${s.cardSand} ${s.continue}`}>
            <img src={coverSvg(mineCourse.title, mineCourse.cover)} alt="" />
            <div>
              <div className={s.tiny}>เรียนต่อจากที่ค้างไว้</div>
              <div className={s.h3} style={{ margin: "0.2rem 0 0.6rem" }}>{mineCourse.title}</div>
              <div className={s.progress}><div style={{ width: `${mine.progress}%` }} /></div>
              <div className={s.tiny} style={{ marginTop: 6 }}>เรียนไปแล้ว {mine.progress}%</div>
            </div>
            <Link href={`/learning/${mineCourse.id}/learn`} className={`${s.btn} ${s.btnPrimary}`}>
              <PlayCircle size={18} /> เรียนต่อ
            </Link>
          </div>
        </div>
      )}

      <div className={styles.container} style={{ marginTop: "3rem", marginBottom: "4rem" }}>
        <CourseFilters
          categories={["ทั้งหมด", ...categories.map((c) => c.name)]}
          selectedCategory={selectedCategory}
          searchTerm={searchTerm}
          onCategoryChange={setSelectedCategory}
          onSearchChange={setSearchTerm}
        />
      </div>
      <PopularCategories categories={cats} />
      <FeaturedCourse courses={featured} />
      <ExperiencedInstructors instructors={toInstructors(courses)} />
      <LearningStats
        courseCount={academyCourses.length}
        learnerCount={pharmacists.length + courses.reduce((n, c) => n + c.enrollments, 0)}
        instructorCount={toInstructors(courses).length}
      />
      <PopularCourses courses={visible} />
      <LearnerReviews reviews={MOCK_REVIEWS} />
    </div>
  );
}
