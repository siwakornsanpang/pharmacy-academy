"use client";

import { useState } from "react";
import { CourseForm, emptyCourse } from "@/components/course-form";
import { Page, PageHeader } from "@/components/ui";

export default function NewCoursePage() {
  const [initial] = useState(emptyCourse);
  return (
    <Page>
      <PageHeader
        title="สร้างคอร์สใหม่"
        subtitle="สร้างโครงคอร์ส 4 ขั้นตอน แล้วเพิ่มบทเรียนและแบบทดสอบในขั้นถัดไป"
        crumbs={[{ label: "คอร์สเรียน", href: "/backoffice/module/academy/courses" }, { label: "สร้างคอร์สใหม่" }]}
      />
      <CourseForm initial={initial} isNew />
    </Page>
  );
}
