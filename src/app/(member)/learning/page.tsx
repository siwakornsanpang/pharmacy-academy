"use client";

import { useMemo, useState } from "react";
import SectionHeader from "@/web/ui/SectionHeader";
import MyCourseCard from "@/web/learning/MyCourseCard";
import pc from "@/web/learning/PopularCourses.module.css";
import LearningBanner from "@/web/learning/LearningBanner";
import CourseFilters from "@/web/learning/courses/CourseFilters";
import PopularCategories from "@/web/learning/PopularCategories";
import FeaturedCourse from "@/web/learning/FeaturedCourse";
import PopularCourses from "@/web/learning/PopularCourses";
import ExperiencedInstructors from "@/web/learning/ExperiencedInstructors";
import LearningStats from "@/web/learning/LearningStats";
import LearnerReviews from "@/web/learning/LearnerReviews";
import styles from "@/web/learning/learning.module.css";
import { useAcademyCourses } from "@/web/academy-ui";
import { MOCK_REVIEWS, isVisible, toCategories, toInstructors } from "@/web/academy";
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

  // คอร์สของฉัน: กำลังเรียน (ล่าสุดก่อน)
  const mine = enrollments
    .filter((e) => e.pharmacistId === member?.id && e.kind === "course" && !e.completed && !e.revokedAt)
    .sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt))
    .slice(0, 3);

  return (
    <div className={styles.page}>
      <LearningBanner />

      <div className={styles.container} style={{ marginTop: "3rem" }}>
        <CourseFilters
          categories={["ทั้งหมด", ...categories.map((c) => c.name)]}
          selectedCategory={selectedCategory}
          searchTerm={searchTerm}
          onCategoryChange={setSelectedCategory}
          onSearchChange={setSearchTerm}
        />
      </div>

      {mine.length > 0 && (
        <section className={pc.section} style={{ paddingBottom: 0 }}>
          <div className={pc.container}>
            <SectionHeader title="คอร์สของฉัน" viewAllHref="/learning/mine" viewAllText="การเรียนของฉัน" />
            <div className={pc.grid}>
              {mine.map((e) => {
                const c = courses.find((x) => x.id === e.refId);
                const cat = categories.find((x) => x.id === c?.categoryId);
                return c ? <MyCourseCard key={e.id} course={c} enrollment={e} categoryName={cat?.name} categoryColor={cat?.color} /> : null;
              })}
            </div>
          </div>
        </section>
      )}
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
