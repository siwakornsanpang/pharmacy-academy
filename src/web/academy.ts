// ตัวแปลงข้อมูลจาก mock store (ชุดเดียวกับหลังบ้าน) → รูปแบบที่คอมโพเนนต์ของ pharmacy-web ใช้
import type { Category, Course, Video } from "@/lib/mock/types";

export interface AcademyCourse {
  id: string;
  title: string;
  summary: string;
  coverUrl: string;
  outcomes: string[];
  instructorName: string;
  studentCount: number;
  rating: number | null;
  categoryName: string;
  categoryColor: string;
  format: "online" | "onsite";
  durationLabel: string;
  cpeLabel: string;
  price: number;
}

export interface AcademyCategory {
  id: string;
  name: string;
  color: string;
  imageUrl: string;
  courseCount: number;
}

export interface AcademyInstructor {
  id: string;
  name: string;
  title: string;
  expertise: string;
  imageUrl: string;
}

export interface AcademyReview {
  id: string;
  rating: number;
  body: string;
  courseTitle: string;
  reviewerName: string;
  reviewerRole: string;
}

export interface AcademyStats {
  courseCount: number;
  learnerCount: number;
  instructorCount: number;
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** ภาพปกคอร์ส — ใช้รูปชุดเดียวกับเว็บ pharmacy-web (ระบบจริงใช้รูปที่อัปโหลดจากหลังบ้าน) */
const COVER_PHOTOS = [
  "/images/public/meeting/meeting2.jpg",
  "/images/public/service/service1.jpg",
  "/images/public/meeting/meeting4.jpg",
  "/images/public/service/service6.jpg",
  "/images/public/meeting/meeting5.jpg",
  "/images/public/service/service5.jpg",
  "/images/public/meeting/meeting1.jpg",
  "/images/public/service/service2.jpg",
  "/images/public/meeting/meeting3.jpg",
];
/** เลือกรูปปกจากรหัสคอร์ส (course-1, course-2 …) ให้แต่ละคอร์สไม่ซ้ำกัน */
export function courseCover(courseId: string) {
  const n = Number(/(\d+)$/.exec(courseId)?.[1]);
  let h = Number.isFinite(n) ? n - 1 : 0;
  if (!Number.isFinite(n)) for (const ch of courseId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_PHOTOS[((h % COVER_PHOTOS.length) + COVER_PHOTOS.length) % COVER_PHOTOS.length];
}

function iconSvg(letter: string, color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="100" fill="${color}"/><text x="100" y="128" text-anchor="middle" fill="#fff" font-family="Kanit, Tahoma, sans-serif" font-size="86" font-weight="600">${esc(letter)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function courseMinutes(c: Course, videos: Video[]) {
  return Math.round(
    c.lessons.reduce((n, l) => {
      if (l.type === "article") return n + (l.readMinutes ?? 5) * 60;
      if (l.type === "link") return n + 60 * 60;
      return n + (videos.find((v) => v.id === l.videoId)?.durationSec ?? 0);
    }, 0) / 60,
  );
}

export function durationLabel(min: number) {
  if (min <= 0) return "—";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} ชม.${m ? ` ${m} นาที` : ""}` : `${m} นาที`;
}

export function toAcademyCourse(c: Course, categories: Category[], videos: Video[]): AcademyCourse {
  const cat = categories.find((x) => x.id === c.categoryId);
  const outcomes = c.details
    .split("\n")
    .filter((l) => l.trim().startsWith("•"))
    .map((l) => l.replace(/^\s*•\s*/, ""));
  return {
    id: c.id,
    title: c.title,
    summary: c.summary,
    coverUrl: courseCover(c.id),
    outcomes: outcomes.length ? outcomes : [c.summary],
    instructorName: c.instructor,
    studentCount: c.enrollments,
    rating: c.rating || null,
    categoryName: cat?.name ?? "ทั่วไป",
    categoryColor: cat?.color ?? "#737300",
    format: "online",
    durationLabel: durationLabel(courseMinutes(c, videos)),
    cpeLabel: c.creditType === "CPE" ? `${c.credits} CPE` : "ไม่มีหน่วยกิต",
    price: c.price,
  };
}

/** คอร์สที่ผู้เรียนเห็น = เผยแพร่แล้วเท่านั้น */
export const isVisible = (c: Course) => c.status === "published";

export function toCategories(categories: Category[], courses: Course[]): AcademyCategory[] {
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color,
    imageUrl: iconSvg(c.name.slice(0, 1), c.color),
    courseCount: courses.filter((x) => isVisible(x) && x.categoryId === c.id).length,
  }));
}

export function toInstructors(courses: Course[]): AcademyInstructor[] {
  const names = [...new Set(courses.filter(isVisible).map((c) => c.instructor).filter(Boolean))];
  let m = 0;
  let f = 0;
  return names.slice(0, 4).map((name, i) => {
    // รูปวิทยากรตัวอย่างจาก pharmacy-web (ภญ. = หญิง)
    const female = /ภญ\./.test(name);
    const photo = female ? `/images/public/learning/instructors/female_${(f++ % 2) + 1}.png` : `/images/public/learning/instructors/male_${(m++ % 2) + 1}.png`;
    const c = courses.find((x) => x.instructor === name)!;
    return {
      id: `ins-${i}`,
      name,
      title: "วิทยากร Pharmacy Academy",
      expertise: c.tags[0] ?? "เภสัชกรรม",
      imageUrl: photo,
    };
  });
}

export const MOCK_REVIEWS: AcademyReview[] = [
  { id: "r1", rating: 5, body: "เนื้อหาตรงกับงานในร้านยา คำถามระหว่างวิดีโอช่วยให้ไม่หลุดโฟกัส", courseTitle: "ทักษะการสื่อสารกับผู้ป่วยในร้านยา", reviewerName: "ภญ.พ***", reviewerRole: "เภสัชกรชุมชน" },
  { id: "r2", rating: 5, body: "สรุปแนวทางล่าสุดได้กระชับ เอาไปใช้กับผู้ป่วยได้ทันที ได้ CPE ด้วย", courseTitle: "การดูแลผู้ป่วยเบาหวานสำหรับเภสัชกร", reviewerName: "ภก.ธ***", reviewerRole: "เภสัชกรโรงพยาบาล" },
  { id: "r3", rating: 4, body: "อยากให้มีกรณีศึกษามากกว่านี้ แต่โดยรวมเข้าใจง่าย", courseTitle: "กฎหมายเภสัชกรรม 2026 ที่ต้องรู้", reviewerName: "ภญ.ศ***", reviewerRole: "เภสัชกรอุตสาหกรรม" },
  { id: "r4", rating: 5, body: "ดูต่อจากจุดเดิมได้ สะดวกมากสำหรับคนทำงานกะ", courseTitle: "ยาลดความดันโลหิต: จากแนวทางสู่การปฏิบัติ", reviewerName: "ภก.ก***", reviewerRole: "เภสัชกรโรงพยาบาล" },
];
