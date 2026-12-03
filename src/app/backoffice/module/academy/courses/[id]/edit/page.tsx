"use client";

import { useParams } from "next/navigation";
import { CourseForm } from "@/components/course-form";
import { Page, PageHeader } from "@/components/ui";
import { useStore } from "@/lib/store";

const A = "/backoffice/module/academy";

export default function EditCoursePage() {
  const { id } = useParams<{ id: string }>();
  const [courses] = useStore("courses");
  const course = courses.find((c) => c.id === id);
  if (!course) return <Page><PageHeader title="ไม่พบคอร์ส" crumbs={[{ label: "คอร์สเรียน", href: `${A}/courses` }]} /></Page>;
  return (
    <Page>
      <PageHeader
        title="แก้ไขข้อมูลคอร์ส"
        subtitle={course.title}
        crumbs={[{ label: "คอร์สเรียน", href: `${A}/courses` }, { label: course.title, href: `${A}/courses/${id}` }, { label: "แก้ไข" }]}
      />
      <CourseForm key={course.id} initial={course} isNew={false} />
    </Page>
  );
}
