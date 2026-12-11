import type {
  Announcement,
  ExamAttempt,
  LessonProgress,
  CertificateTemplate,
  Article,
  Category,
  Coupon,
  Course,
  ActivityCode,
  CpeSettings,
  CreditRecord,
  Enrollment,
  GradingAttempt,
  Lesson,
  Order,
  Pharmacist,
  Question,
  QuizSettings,
  RefundRequest,
  Transaction,
  Video,
} from "./types";

// ---------- helpers (deterministic) ----------
let seed = 42;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;

const TODAY = new Date("2026-12-03T10:00:00+07:00");
export function daysAgo(n: number, hour = 10) {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - n);
  d.setHours(hour, int(0, 59));
  return d.toISOString();
}
export function daysAhead(n: number) {
  return daysAgo(-n);
}

// ---------- Categories ----------
export const categories: Category[] = [
  {
    id: "cat-1",
    name: "เภสัชกรรมคลินิก",
    description: "การดูแลผู้ป่วยและการใช้ยาอย่างสมเหตุผล",
    color: "#737300",
    subcategories: [
      { id: "sub-1", name: "โรคเรื้อรัง" },
      { id: "sub-2", name: "เภสัชกรรมผู้สูงอายุ" },
    ],
  },
  {
    id: "cat-2",
    name: "เภสัชกรรมชุมชน",
    description: "ร้านยาและการให้คำปรึกษา",
    color: "#2f7d5b",
    subcategories: [
      { id: "sub-3", name: "การสื่อสารกับผู้ป่วย" },
      { id: "sub-4", name: "การจัดการร้านยา" },
    ],
  },
  {
    id: "cat-3",
    name: "กฎหมายและจริยธรรม",
    description: "กฎหมายยา พ.ร.บ. วิชาชีพ และจรรยาบรรณ",
    color: "#8a5a2b",
    subcategories: [{ id: "sub-5", name: "พ.ร.บ.ยา" }],
  },
  {
    id: "cat-4",
    name: "เภสัชกรรมอุตสาหการ",
    description: "การผลิต ควบคุมคุณภาพ และ GMP",
    color: "#3b6b9a",
    subcategories: [{ id: "sub-6", name: "GMP" }],
  },
  {
    id: "cat-5",
    name: "สมุนไพรและการแพทย์ทางเลือก",
    description: "ผลิตภัณฑ์สมุนไพรและหลักฐานเชิงประจักษ์",
    color: "#7a4f9a",
    subcategories: [],
  },
];

export const allTags = ["เบาหวาน", "ความดัน", "ยาปฏิชีวนะ", "AMR", "ผู้สูงอายุ", "ร้านยา", "GMP", "สมุนไพร", "กฎหมาย", "วัคซีน"];

// ---------- Pharmacists ----------
const firstNames = ["ภญ.สุภาวดี", "ภก.ธนากร", "ภญ.ณัฐธิดา", "ภก.วรวุฒิ", "ภญ.กมลชนก", "ภก.ปิยะพงษ์", "ภญ.อรอุมา", "ภก.ศุภชัย", "ภญ.พิมพ์ชนก", "ภก.อนุชา", "ภญ.ชลธิชา", "ภก.กิตติพัฒน์", "ภญ.รัตนาภรณ์", "ภก.ณัฐวุฒิ", "ภญ.ศิริพร", "ภก.สมชาย"];
const lastNames = ["ใจดี", "ศรีสุข", "วงศ์ไทย", "พรหมมา", "รักษ์ยา", "แสงทอง", "มณีรัตน์", "บุญมี", "ทองคำ", "สุวรรณ", "เจริญผล", "กาญจนา"];
const workplaces = ["โรงพยาบาลศิริราช", "ร้านยาเภสัชชุมชน", "โรงพยาบาลรามาธิบดี", "รพ.สต.บางกรวย", "บริษัทยาไทย จำกัด", "โรงพยาบาลจุฬาลงกรณ์", "ร้านยาคลินิกเฮลท์", "โรงพยาบาลมหาราชนครเชียงใหม่"];

export const pharmacists: Pharmacist[] = Array.from({ length: 32 }, (_, i) => {
  const name = `${firstNames[i % firstNames.length]} ${lastNames[(i * 7) % lastNames.length]}`;
  return {
    id: `ph-${i + 1}`,
    name,
    license: `ภ.${String(20000 + i * 917).padStart(5, "0")}`,
    email: `pharmacist${i + 1}@example.com`,
    phone: `08${int(1, 9)}-${int(100, 999)}-${int(1000, 9999)}`,
    workplace: pick(workplaces),
    status: i % 9 === 4 ? "inactive" : "active",
    joinedAt: daysAgo(int(20, 600)),
    lastLoginAt: daysAgo(int(0, 30)),
  };
});

// ---------- Videos ----------
const videoNames = [
  "บทนำการใช้ยาในผู้ป่วยเบาหวาน",
  "Insulin titration ในทางปฏิบัติ",
  "ยาลดความดันกลุ่ม ACEI/ARB",
  "การติดตามอาการไม่พึงประสงค์",
  "ทักษะการซักประวัติในร้านยา",
  "การสื่อสารเมื่อผู้ป่วยไม่ร่วมมือใช้ยา",
  "พ.ร.บ.ยา ฉบับปรับปรุงล่าสุด",
  "จรรยาบรรณวิชาชีพเภสัชกรรม",
  "หลัก GMP สำหรับโรงงานยา",
  "การทวนสอบกระบวนการผลิต",
  "ยาปฏิชีวนะกับปัญหา AMR",
  "Antibiotic stewardship ในโรงพยาบาล",
  "การใช้ยาในผู้สูงอายุ: Beers criteria",
  "Deprescribing อย่างปลอดภัย",
  "สมุนไพรกับปฏิกิริยาระหว่างยา",
  "Preview: เภสัชกรรมคลินิกขั้นสูง",
];

// รหัสกิจกรรมจำลอง รูปแบบใกล้เคียงของจริง เช่น 1002-2-000-001-03-2566 (ปีท้ายเป็น พ.ศ.)
function mockCodes(prefix: string, n: number, years: number[]): ActivityCode[] {
  return years.map((y) => ({ year: y, code: `${prefix}-2-000-${String(n).padStart(3, "0")}-${String(int(1, 12)).padStart(2, "0")}-${y + 543}` }));
}
export function codeForYear(codes: ActivityCode[], year: number) {
  return codes.find((c) => c.year === year)?.code;
}

// ---------- Question helpers ----------
let qid = 0;
function mcq(text: string, opts: string[], correct: number, score = 1, atSeconds?: number): Question {
  qid += 1;
  return {
    id: `q-${qid}`,
    type: "MULTIPLE_CHOICE",
    text,
    options: opts.map((t, i) => ({ id: `q-${qid}-o${i}`, text: t, isCorrect: i === correct })),
    score,
    atSeconds,
  };
}
function tf(text: string, isTrue: boolean, score = 1, atSeconds?: number): Question {
  qid += 1;
  return {
    id: `q-${qid}`,
    type: "TRUE_FALSE",
    text,
    options: [
      { id: `q-${qid}-t`, text: "ถูก", isCorrect: isTrue },
      { id: `q-${qid}-f`, text: "ผิด", isCorrect: !isTrue },
    ],
    score,
    atSeconds,
  };
}
function free(text: string, score = 5, atSeconds?: number): Question {
  qid += 1;
  return { id: `q-${qid}`, type: "FREE_TEXT", text, options: [], score, atSeconds };
}

function quiz(questions: Question[], passPercent = 70, maxAttempts: number | null = 3, timeLimitMinutes: number | null = null): QuizSettings {
  return { passPercent, maxAttempts, timeLimitMinutes, questions };
}

// ---------- Courses ----------
interface CourseSeed {
  title: string;
  summary: string;
  categoryId: string;
  subcategoryId: string | null;
  tags: string[];
  instructor: string;
  price: number;
  creditType: Course["creditType"];
  credits: number;
  status: Course["status"];
  cover: string;
  videoIdx: number[];
}

const courseSeeds: CourseSeed[] = [
  { title: "การดูแลผู้ป่วยเบาหวานสำหรับเภสัชกร", summary: "ปรับขนาดยา ติดตามผล และให้คำปรึกษาผู้ป่วยเบาหวานชนิดที่ 2", categoryId: "cat-1", subcategoryId: "sub-1", tags: ["เบาหวาน"], instructor: "รศ.ภก.ดร.ประเสริฐ ใจงาม", price: 1500, creditType: "CPE", credits: 3, status: "published", cover: "#737300", videoIdx: [0, 1, 3] },
  { title: "ยาลดความดันโลหิต: จากแนวทางสู่การปฏิบัติ", summary: "ทบทวน guideline และกรณีศึกษาการเลือกยาลดความดัน", categoryId: "cat-1", subcategoryId: "sub-1", tags: ["ความดัน"], instructor: "ภญ.ดร.วิไลวรรณ ศรีงาม", price: 1200, creditType: "CPE", credits: 2.5, status: "published", cover: "#2f7d5b", videoIdx: [2, 3] },
  { title: "ทักษะการสื่อสารกับผู้ป่วยในร้านยา", summary: "เทคนิคการซักประวัติและการให้คำปรึกษาอย่างมีประสิทธิภาพ", categoryId: "cat-2", subcategoryId: "sub-3", tags: ["ร้านยา"], instructor: "ภก.ธีรวัฒน์ มีสุข", price: 0, creditType: "CPE", credits: 1.5, status: "published", cover: "#3b6b9a", videoIdx: [4, 5] },
  { title: "กฎหมายเภสัชกรรม 2026 ที่ต้องรู้", summary: "สรุปการเปลี่ยนแปลงสำคัญของ พ.ร.บ.ยา และจรรยาบรรณวิชาชีพ", categoryId: "cat-3", subcategoryId: "sub-5", tags: ["กฎหมาย"], instructor: "อ.ภก.สมศักดิ์ นิติธรรม", price: 900, creditType: "CPE", credits: 2, status: "published", cover: "#8a5a2b", videoIdx: [6, 7] },
  { title: "GMP สำหรับเภสัชกรโรงงาน", summary: "หลักเกณฑ์วิธีการที่ดีในการผลิตยาและการทวนสอบ", categoryId: "cat-4", subcategoryId: "sub-6", tags: ["GMP"], instructor: "ภญ.ดร.อัญชลี ผลิตดี", price: 2500, creditType: "CPE", credits: 4, status: "published", cover: "#555b38", videoIdx: [8, 9] },
  { title: "Antibiotic Stewardship & AMR", summary: "บทบาทเภสัชกรในการลดเชื้อดื้อยา", categoryId: "cat-1", subcategoryId: null, tags: ["ยาปฏิชีวนะ", "AMR"], instructor: "ผศ.ภก.ดร.กฤษดา ปลอดเชื้อ", price: 1800, creditType: "CPE", credits: 3, status: "published", cover: "#9b3b3b", videoIdx: [10, 11] },
  { title: "การใช้ยาอย่างปลอดภัยในผู้สูงอายุ", summary: "Beers criteria, deprescribing และการทบทวนรายการยา", categoryId: "cat-1", subcategoryId: "sub-2", tags: ["ผู้สูงอายุ"], instructor: "ภญ.ดร.นภา อายุยืน", price: 1500, creditType: "CPE", credits: 3, status: "draft", cover: "#7a4f9a", videoIdx: [12, 13] },
  { title: "สมุนไพรกับปฏิกิริยาระหว่างยา", summary: "หลักฐานเชิงประจักษ์และข้อควรระวังในการใช้ร่วมกับยาแผนปัจจุบัน", categoryId: "cat-5", subcategoryId: null, tags: ["สมุนไพร"], instructor: "ภก.ดร.ไพโรจน์ สมุนไพร", price: 600, creditType: "none", credits: 0, status: "draft", cover: "#4f7a3a", videoIdx: [14] },
  { title: "เภสัชกรรมคลินิกขั้นสูง (รุ่นปี 2025)", summary: "คอร์สรุ่นเก่า เก็บไว้เพื่อการอ้างอิงใบรับรอง", categoryId: "cat-1", subcategoryId: null, tags: [], instructor: "คณะวิทยากรสภาเภสัชกรรม", price: 3500, creditType: "CPE", credits: 6, status: "archived", cover: "#6b705c", videoIdx: [15] },
];

export const videos: Video[] = videoNames.map((name, i) => {
  const courseIndex = courseSeeds.findIndex((c) => c.videoIdx.includes(i));
  return {
    id: `vid-${i + 1}`,
    name,
    categoryId: courseIndex >= 0 ? courseSeeds[courseIndex].categoryId : "cat-1",
    courseId: courseIndex >= 0 ? `course-${courseIndex + 1}` : null,
    durationSec: int(8 * 60, 42 * 60),
    status: i === 13 ? "PROCESSING" : i === 14 ? "FAILED" : "READY",
    provider: "VIMEO",
    resourceId: String(900000000 + i * 1373),
    createdAt: daysAgo(int(10, 200)),
  };
});
// วิดีโอที่ยังไม่ถูกใช้
videos.push(
  { id: "vid-17", name: "สัมภาษณ์พิเศษ: อนาคตวิชาชีพเภสัชกรรม", categoryId: "cat-2", courseId: null, durationSec: 1820, status: "READY", provider: "VIMEO", resourceId: "900099001", createdAt: daysAgo(3) },
  { id: "vid-18", name: "อัปโหลดใหม่_ไม่มีชื่อ", categoryId: "cat-1", courseId: null, durationSec: 0, status: "PROCESSING", provider: "VIMEO", resourceId: "900099002", createdAt: daysAgo(0) },
);

// บทเรียนแบบบทความ (ตัวอย่างในคอร์สที่ 1 และ 3) — แทรกเป็นบทที่ 2
function withArticleLesson(seedIdx: number, lessons: Lesson[]): Lesson[] {
  if (seedIdx !== 0 && seedIdx !== 2) return lessons;
  const art: Lesson = {
    id: `course-${seedIdx + 1}-la`,
    type: "article",
    title: seedIdx === 0 ? "บทอ่าน: สรุปแนวทางเวชปฏิบัติโรคเบาหวาน" : "บทอ่าน: เทคนิคการซักประวัติ 5 ขั้นตอน",
    description: "บทความสรุปให้อ่านก่อนเข้าบทถัดไป",
    videoId: null,
    articleId: seedIdx === 0 ? "art-1" : null,
    content:
      "<h2>ประเด็นสำคัญ</h2><p>สรุปเนื้อหาหลักที่เภสัชกรควรรู้ก่อนเข้าสู่บทถัดไป อ่านประมาณ 8 นาที</p><ul><li>เป้าหมายการรักษา</li><li>การเลือกยาเบื้องต้น</li><li>การติดตามผลและอาการไม่พึงประสงค์</li></ul><h3>ตัวอย่างกรณีศึกษา</h3><p>ผู้ป่วยชาย 58 ปี มารับยาต่อเนื่อง ... (เนื้อหาตัวอย่าง)</p>",
    readMinutes: 8,
    documents: [],
    videoQuestions: [],
    quiz: quiz([tf("ควรติดตามผลการรักษาทุกครั้งที่ผู้ป่วยมารับยา", true), mcq("ข้อใดเป็นเป้าหมายหลักที่กล่าวถึงในบทอ่าน?", ["ข้อ ก", "ข้อ ข", "ข้อ ค"], 0)], 60, null),
  };
  return [lessons[0], art, ...lessons.slice(1)].map((l, i) => (l.type === "article" ? l : { ...l, title: l.title.replace(/^บทที่ \d+:/, `บทที่ ${i + 1}:`) }));
}

function buildLessons(seedIdx: number, videoIdx: number[]): Lesson[] {
  return videoIdx.map((vi, li) => {
    const v = videos[vi];
    const dur = v.durationSec;
    return {
      id: `course-${seedIdx + 1}-l${li + 1}`,
      title: `บทที่ ${li + 1}: ${v.name}`,
      description: "เนื้อหาหลักของบทเรียน พร้อมเอกสารประกอบให้ดาวน์โหลด",
      videoId: v.id,
      documents: li === 0 ? [{ id: `doc-${seedIdx}-${li}`, name: "สไลด์ประกอบการบรรยาย.pdf", sizeKb: 2480 }] : [],
      videoQuestions:
        li === 0
          ? [
              mcq("ข้อใดเป็นเป้าหมาย HbA1c ทั่วไปของผู้ใหญ่?", ["< 6%", "< 7%", "< 8%", "< 9%"], 1, 1, Math.round(dur * 0.25)),
              tf("ควรตรวจการทำงานของไตก่อนเริ่มยานี้", true, 1, Math.round(dur * 0.55)),
              free("อธิบายสั้น ๆ ว่าจะให้คำแนะนำผู้ป่วยอย่างไร", 2, Math.round(dur * 0.85)),
            ]
          : [mcq("ประเด็นสำคัญของช่วงนี้คืออะไร?", ["ตัวเลือก A", "ตัวเลือก B", "ตัวเลือก C"], 0, 1, Math.round(dur * 0.5))],
      quiz:
        li === 0
          ? quiz([mcq("ยาใดเป็น first-line ตามแนวทาง?", ["Metformin", "Glipizide", "Insulin", "Acarbose"], 0), tf("ยานี้ทำให้น้ำตาลต่ำได้บ่อย", false)], 60, 3)
          : null,
    };
  });
}

export const courses: Course[] = courseSeeds.map((c, i) => {
  const enrollments = c.status === "draft" ? 0 : int(40, 420);
  return {
    id: `course-${i + 1}`,
    title: c.title,
    summary: c.summary,
    details: `${c.summary}\n\nวัตถุประสงค์การเรียนรู้:\n• เข้าใจหลักการสำคัญ\n• ประยุกต์ใช้กับผู้ป่วยจริง\n• ประเมินผลและติดตามการรักษาได้`,
    categoryId: c.categoryId,
    subcategoryId: c.subcategoryId,
    tags: c.tags,
    instructor: c.instructor,
    language: "ไทย",
    level: pick(["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"] as const),
    price: c.price,
    creditType: c.creditType,
    credits: c.credits,
    activityCodes: c.creditType === "none" ? [] : mockCodes("1001", i + 1, c.status === "draft" ? [2026] : [2025, 2026]),
    previewVideoId: videos[c.videoIdx[0]].id,
    maxStudents: i % 3 === 0 ? 500 : null,
    enrollDeadline: c.status === "published" ? daysAhead(int(30, 120)) : null,
    endAt: c.status === "published" ? daysAhead(int(150, 365)) : null,
    hasCertificate: c.creditType !== "none",
    status: c.status,
    cover: c.cover,
    enrollments,
    completions: Math.floor(enrollments * (0.35 + rnd() * 0.4)),
    rating: c.status === "draft" ? 0 : Math.round((4 + rnd()) * 10) / 10,
    revenue: enrollments * c.price,
    createdAt: daysAgo(int(60, 400)),
    updatedAt: daysAgo(int(0, 30)),
    publishedAt: c.status === "draft" ? null : daysAgo(int(30, 300)),
    lessons: withArticleLesson(i, buildLessons(i, c.videoIdx)),
    exam:
      c.status === "draft" && i === 7
        ? null
        : quiz(
            [
              mcq("ข้อใดถูกต้องที่สุดเกี่ยวกับหัวข้อของคอร์สนี้?", ["คำตอบ ก", "คำตอบ ข", "คำตอบ ค", "คำตอบ ง"], 2, 2),
              mcq("กรณีศึกษา: ควรเลือกการรักษาใด?", ["ทางเลือก 1", "ทางเลือก 2", "ทางเลือก 3"], 0, 2),
              tf("เภสัชกรควรติดตามผลการรักษาทุกครั้งที่ผู้ป่วยมารับยา", true, 1),
              free("อธิบายแนวทางการให้คำปรึกษาผู้ป่วยในกรณีศึกษานี้ (อัตนัย)", 5),
            ],
            70,
            2,
            60,
          ),
  };
});

// ---------- Articles ----------
const articleContent = `<h2>บทนำ</h2><p>บทความนี้สรุปประเด็นสำคัญสำหรับเภสัชกรในการปฏิบัติงานจริง พร้อมแหล่งอ้างอิงที่เชื่อถือได้</p><h3>ประเด็นสำคัญ</h3><ul><li>หลักฐานเชิงประจักษ์ล่าสุด</li><li>ข้อควรระวังในการใช้ยา</li><li>แนวทางการให้คำปรึกษา</li></ul><p>หลังอ่านจบ ผู้อ่านสามารถทำแบบทดสอบเพื่อรับหน่วยกิตการศึกษาต่อเนื่องได้</p>`;

export const articles: Article[] = [
  { title: "อัปเดตแนวทางการรักษาเบาหวาน 2026", categoryId: "cat-1", tags: ["เบาหวาน"], author: "ภญ.ดร.วิไลวรรณ ศรีงาม", cover: "#737300", status: "published", price: 0, creditType: "CPE", credits: 1 },
  { title: "เภสัชกรกับการคัดกรองความดันโลหิตในร้านยา", categoryId: "cat-2", tags: ["ความดัน", "ร้านยา"], author: "ภก.ธีรวัฒน์ มีสุข", cover: "#2f7d5b", status: "published", price: 150, creditType: "CPE", credits: 1 },
  { title: "สรุป พ.ร.บ.ยา ฉบับใหม่ใน 10 นาที", categoryId: "cat-3", tags: ["กฎหมาย"], author: "อ.ภก.สมศักดิ์ นิติธรรม", cover: "#8a5a2b", status: "published", price: 0, creditType: "none", credits: 0 },
  { title: "การใช้ยาปฏิชีวนะอย่างสมเหตุผลในเด็ก", categoryId: "cat-1", tags: ["ยาปฏิชีวนะ", "AMR"], author: "ผศ.ภก.ดร.กฤษดา ปลอดเชื้อ", cover: "#9b3b3b", status: "published", price: 200, creditType: "CPE", credits: 1.5 },
  { title: "กัญชาทางการแพทย์: หลักฐานและข้อควรระวัง", categoryId: "cat-5", tags: ["สมุนไพร"], author: "ภก.ดร.ไพโรจน์ สมุนไพร", cover: "#4f7a3a", status: "draft", price: 0, creditType: "CPE", credits: 1 },
  { title: "วัคซีนไข้หวัดใหญ่ในผู้สูงอายุ", categoryId: "cat-1", tags: ["วัคซีน", "ผู้สูงอายุ"], author: "ภญ.ดร.นภา อายุยืน", cover: "#3b6b9a", status: "draft", price: 0, creditType: "CPE", credits: 0.5 },
  { title: "บทความเก่า: แนวทาง GMP ปี 2024", categoryId: "cat-4", tags: ["GMP"], author: "ภญ.ดร.อัญชลี ผลิตดี", cover: "#6b705c", status: "archived", price: 0, creditType: "CPE", credits: 1 },
].map((a, i) => {
  const views = a.status === "draft" ? 0 : int(300, 5200);
  const testTakers = a.creditType === "none" ? 0 : Math.floor(views * (0.15 + rnd() * 0.2));
  return {
    id: `art-${i + 1}`,
    title: a.title,
    excerpt: "สรุปประเด็นสำคัญที่เภสัชกรควรรู้ พร้อมแบบทดสอบท้ายบทความเพื่อรับหน่วยกิต",
    content: articleContent,
    categoryId: a.categoryId,
    tags: a.tags,
    author: a.author,
    cover: a.cover,
    status: a.status as Article["status"],
    price: a.price,
    creditType: a.creditType as Article["creditType"],
    credits: a.credits,
    activityCodes: a.creditType === "none" ? [] : mockCodes("2001", i + 1, a.status === "draft" ? [2026] : [2025, 2026]),
    readMinutes: int(5, 15),
    views,
    testTakers,
    passed: Math.floor(testTakers * (0.6 + rnd() * 0.3)),
    createdAt: daysAgo(int(20, 200)),
    publishedAt: a.status === "draft" ? null : daysAgo(int(5, 150)),
    test:
      a.creditType === "none"
        ? null
        : quiz(
            [
              mcq("ประเด็นหลักของบทความนี้คืออะไร?", ["ข้อ ก", "ข้อ ข", "ข้อ ค", "ข้อ ง"], 1),
              mcq("ข้อใดเป็นข้อควรระวังที่กล่าวถึงในบทความ?", ["ข้อ ก", "ข้อ ข", "ข้อ ค"], 2),
              tf("แนวทางนี้ใช้ได้กับผู้ป่วยทุกกลุ่ม", false),
              ...(i === 3 ? [free("ยกตัวอย่างการนำความรู้ไปใช้ในงานของท่าน", 4)] : []),
            ],
            80,
            null,
          ),
  };
});

// ---------- Enrollments ----------
export const enrollments: Enrollment[] = [];
pharmacists.forEach((p, pi) => {
  const n = pi % 5 === 0 ? 0 : int(1, 4);
  const pubCourses = courses.filter((c) => c.status !== "draft");
  for (let k = 0; k < n; k++) {
    const c = pubCourses[(pi + k * 3) % pubCourses.length];
    if (enrollments.some((e) => e.pharmacistId === p.id && e.refId === c.id)) continue;
    const progress = pick([100, 100, 100, 80, 45, 10]);
    const completed = progress === 100;
    enrollments.push({
      id: `en-${enrollments.length + 1}`,
      pharmacistId: p.id,
      kind: "course",
      refId: c.id,
      progress,
      watchPercent: completed ? 100 : progress,
      completed,
      ...(() => {
        const doneAgo = int(0, 420);
        return completed
          ? { enrolledAt: daysAgo(doneAgo + int(7, 45)), completedAt: daysAgo(doneAgo) }
          : { enrolledAt: daysAgo(int(10, 180)), completedAt: null };
      })(),
      certificateCode: completed && c.hasCertificate ? `PA-${2026}-${String(enrollments.length + 1).padStart(5, "0")}` : null,
    });
  }
  if (pi % 3 === 1) {
    const a = articles[pi % 4];
    enrollments.push({
      id: `en-${enrollments.length + 1}`,
      pharmacistId: p.id,
      kind: "article",
      refId: a.id,
      progress: 100,
      watchPercent: 100,
      completed: true,
      enrolledAt: daysAgo(int(5, 60)),
      completedAt: daysAgo(int(0, 4)),
      certificateCode: a.creditType !== "none" ? `PA-A-${String(enrollments.length + 1).padStart(5, "0")}` : null,
    });
  }
});

// ตัวอย่างสิทธิ์ที่เจ้าหน้าที่ให้ด้วยมือ
[
  { ph: "ph-26", course: "course-1", reason: "organization" as const, note: "รพ.ศิริราช อบรมกลุ่ม รุ่น 1/2569", d: 6 },
  { ph: "ph-27", course: "course-1", reason: "organization" as const, note: "รพ.ศิริราช อบรมกลุ่ม รุ่น 1/2569", d: 6 },
  { ph: "ph-28", course: "course-1", reason: "organization" as const, note: "รพ.ศิริราช อบรมกลุ่ม รุ่น 1/2569", d: 6 },
  { ph: "ph-30", course: "course-4", reason: "free" as const, note: "วิทยากรรับเชิญ", d: 15 },
  { ph: "ph-31", course: "course-2", reason: "offline_payment" as const, note: "โอนเงินแล้ว ระบบไม่ตัดสถานะ (ใบเสร็จ 0451/2569)", d: 3 },
].forEach((g) => {
  if (enrollments.some((e) => e.pharmacistId === g.ph && e.refId === g.course)) return;
  enrollments.push({
    id: `en-m${enrollments.length + 1}`,
    pharmacistId: g.ph,
    kind: "course",
    refId: g.course,
    progress: g.d > 10 ? 60 : 15,
    watchPercent: g.d > 10 ? 60 : 15,
    completed: false,
    enrolledAt: daysAgo(g.d),
    completedAt: null,
    certificateCode: null,
    source: "manual",
    grantReason: g.reason,
    grantedBy: "admin",
    grantNote: g.note,
    accessUntil: null,
    revokedAt: null,
  });
});

// ---------- Credit records (CPE) ----------
export const creditRecords: CreditRecord[] = enrollments
  .filter((e) => e.completed)
  .flatMap((e) => {
    const ref = e.kind === "course" ? courses.find((c) => c.id === e.refId)! : articles.find((a) => a.id === e.refId)!;
    if (ref.creditType === "none") return [];
    return [
      {
        id: `cr-${e.id}`,
        pharmacistId: e.pharmacistId,
        type: ref.creditType,
        source: e.kind,
        refId: ref.id,
        refTitle: ref.title,
        credits: ref.credits,
        activityCode: codeForYear(ref.activityCodes, new Date(e.completedAt!).getFullYear()) ?? "",
        earnedAt: e.completedAt!,
        // รายการเก่ากว่า 45 วันส่งรายงานไปแล้ว รายการใหม่สุ่มว่าส่งหรือยัง
        reportStatus: new Date(e.completedAt!) < new Date(daysAgo(45)) || rnd() > 0.45 ? "submitted" : "pending",
      } as CreditRecord,
    ];
  });

// ---------- Coupons ----------
export const coupons: Coupon[] = [
  { id: "cp-1", code: "WELCOME2026", name: "ส่วนลดสมาชิกใหม่", type: "PERCENT", value: 20, usageLimit: 500, perUserLimit: 1, minOrder: 0, startAt: daysAgo(60), endAt: daysAhead(60), active: true, scope: "all", courseIds: [], categoryIds: [], used: 132 },
  { id: "cp-2", code: "CLINIC500", name: "ลด 500 บาท หมวดเภสัชกรรมคลินิก", type: "FIXED", value: 500, usageLimit: 100, perUserLimit: 1, minOrder: 1500, startAt: daysAgo(20), endAt: daysAhead(40), active: true, scope: "categories", courseIds: [], categoryIds: ["cat-1"], used: 38 },
  { id: "cp-3", code: "GMPDAY", name: "โปรโมชันคอร์ส GMP", type: "PERCENT", value: 15, usageLimit: 50, perUserLimit: 1, minOrder: 0, startAt: daysAgo(10), endAt: daysAhead(5), active: true, scope: "courses", courseIds: ["course-5"], categoryIds: [], used: 12 },
  { id: "cp-4", code: "NEWYEAR25", name: "ปีใหม่ 2025", type: "PERCENT", value: 25, usageLimit: 300, perUserLimit: 1, minOrder: 0, startAt: daysAgo(340), endAt: daysAgo(300), active: false, scope: "all", courseIds: [], categoryIds: [], used: 287 },
];

// ---------- Orders / Transactions ----------
const methods = ["credit_card", "promptpay", "promptpay", "bank_transfer"] as const;
export const orders: Order[] = [];
export const transactions: Transaction[] = [];
enrollments
  .filter((e) => {
    const ref = e.kind === "course" ? courses.find((c) => c.id === e.refId) : articles.find((a) => a.id === e.refId);
    return ref && ref.price > 0;
  })
  .forEach((e, i) => {
    const ref = e.kind === "course" ? courses.find((c) => c.id === e.refId)! : articles.find((a) => a.id === e.refId)!;
    const coupon = i % 4 === 0 ? coupons[0] : null;
    const discount = coupon ? Math.round((ref.price * coupon.value) / 100) : 0;
    const status: Order["status"] = i === 3 ? "REFUNDED" : "PAID";
    const method = methods[i % methods.length];
    const id = `ord-${i + 1}`;
    orders.push({
      id,
      orderNo: `PA${2026}${String(1201 + i).padStart(6, "0")}`,
      pharmacistId: e.pharmacistId,
      items: [{ kind: e.kind, refId: ref.id, title: ref.title, price: ref.price }],
      subtotal: ref.price,
      discount,
      couponCode: coupon?.code ?? null,
      total: ref.price - discount,
      method,
      status,
      createdAt: e.enrolledAt,
      paidAt: e.enrolledAt,
    });
    transactions.push({
      id: `tx-${i + 1}`,
      ref: `TXN${String(880000 + i * 37)}`,
      orderId: id,
      gateway: method === "bank_transfer" ? "Manual (สลิป)" : "2C2P",
      method,
      amount: ref.price - discount,
      status: "SUCCESS",
      createdAt: e.enrolledAt,
    });
  });
// คำสั่งซื้อรอชำระ / ยกเลิก
[
  { ph: "ph-2", c: courses[4], status: "PENDING" as const, d: 0 },
  { ph: "ph-11", c: courses[5], status: "PENDING" as const, d: 1 },
  { ph: "ph-14", c: courses[0], status: "CANCELLED" as const, d: 6 },
  { ph: "ph-20", c: courses[3], status: "PENDING" as const, d: 0 },
].forEach((o, k) => {
  const i = orders.length;
  const id = `ord-${i + 1}`;
  const method = o.status === "PENDING" && k === 1 ? "bank_transfer" : "promptpay";
  orders.push({
    id,
    orderNo: `PA${2026}${String(1201 + i).padStart(6, "0")}`,
    pharmacistId: o.ph,
    items: [{ kind: "course", refId: o.c.id, title: o.c.title, price: o.c.price }],
    subtotal: o.c.price,
    discount: 0,
    couponCode: null,
    total: o.c.price,
    method,
    status: o.status,
    createdAt: daysAgo(o.d, 14),
    paidAt: null,
  });
  transactions.push({
    id: `tx-${i + 1}`,
    ref: `TXN${String(990000 + i * 41)}`,
    orderId: id,
    gateway: method === "bank_transfer" ? "Manual (สลิป)" : "2C2P",
    method,
    amount: o.c.price,
    status: o.status === "CANCELLED" ? "FAIL" : "PENDING",
    createdAt: daysAgo(o.d, 14),
  });
});
orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

// ---------- Refund requests ----------
const paid = orders.filter((o) => o.status === "PAID");
export const refundRequests: RefundRequest[] = [
  { o: paid[0], reason: "สมัครซ้ำ ชำระเงินสองครั้ง", status: "PENDING" as const, d: 1 },
  { o: paid[2], reason: "ไม่สามารถเข้าเรียนได้ตามกำหนด", status: "PENDING" as const, d: 2 },
  { o: paid[5], reason: "เนื้อหาไม่ตรงกับที่ต้องการ", status: "REJECTED" as const, d: 12 },
  { o: orders.find((o) => o.status === "REFUNDED")!, reason: "ระบบตัดเงินผิดพลาด", status: "APPROVED" as const, d: 20 },
]
  .filter((r) => r.o)
  .map((r, i) => ({
    id: `rf-${i + 1}`,
    orderId: r.o.id,
    pharmacistId: r.o.pharmacistId,
    itemTitle: r.o.items[0].title,
    amount: r.o.total,
    reason: r.reason,
    status: r.status,
    requestedAt: daysAgo(r.d),
    decidedAt: r.status === "PENDING" ? null : daysAgo(r.d - 1),
    note: r.status === "REJECTED" ? "เรียนไปแล้วเกิน 50% ไม่เข้าเงื่อนไขคืนเงิน" : "",
  }));

// ---------- Grading queue ----------
function attempt(i: number, phId: string, source: "course" | "article", refId: string, title: string, d: number, status: "pending" | "graded"): GradingAttempt {
  return {
    id: `att-${i}`,
    pharmacistId: phId,
    source,
    refId,
    title,
    passPercent: 70,
    submittedAt: daysAgo(d, 9 + i),
    status,
    gradedAt: status === "graded" ? daysAgo(d - 1) : undefined,
    answers: [
      {
        id: `att-${i}-a1`,
        questionText: "ข้อใดถูกต้องที่สุดเกี่ยวกับหัวข้อของคอร์สนี้?",
        type: "MULTIPLE_CHOICE",
        options: [
          { id: "a", text: "คำตอบ ก", isCorrect: false },
          { id: "b", text: "คำตอบ ข", isCorrect: false },
          { id: "c", text: "คำตอบ ค", isCorrect: true },
          { id: "d", text: "คำตอบ ง", isCorrect: false },
        ],
        answerText: "c",
        maxScore: 2,
        autoScore: 2,
      },
      {
        id: `att-${i}-a2`,
        questionText: "กรณีศึกษา: ควรเลือกการรักษาใด?",
        type: "MULTIPLE_CHOICE",
        options: [
          { id: "a", text: "ทางเลือก 1", isCorrect: true },
          { id: "b", text: "ทางเลือก 2", isCorrect: false },
          { id: "c", text: "ทางเลือก 3", isCorrect: false },
        ],
        answerText: i % 2 ? "a" : "b",
        maxScore: 2,
        autoScore: i % 2 ? 2 : 0,
      },
      {
        id: `att-${i}-a3`,
        questionText: "เภสัชกรควรติดตามผลการรักษาทุกครั้งที่ผู้ป่วยมารับยา",
        type: "TRUE_FALSE",
        options: [
          { id: "t", text: "ถูก", isCorrect: true },
          { id: "f", text: "ผิด", isCorrect: false },
        ],
        answerText: "t",
        maxScore: 1,
        autoScore: 1,
      },
      {
        id: `att-${i}-a4`,
        questionText: "อธิบายแนวทางการให้คำปรึกษาผู้ป่วยในกรณีศึกษานี้ (อัตนัย)",
        type: "FREE_TEXT",
        answerText:
          "จะเริ่มจากการซักประวัติการใช้ยาเดิมทั้งหมด ตรวจสอบปฏิกิริยาระหว่างยา อธิบายวิธีใช้ยาใหม่ให้ผู้ป่วยเข้าใจ พร้อมนัดติดตามผลการรักษาภายใน 2 สัปดาห์ และให้ผู้ป่วยทวนกลับวิธีใช้ยา",
        maxScore: 5,
        modelAnswer: "ซักประวัติ → ตรวจ DI → อธิบายวิธีใช้ → teach-back → นัดติดตาม",
        score: status === "graded" ? 4 : undefined,
        feedback: status === "graded" ? "ครบถ้วนดี ควรเพิ่มเรื่องอาการไม่พึงประสงค์" : undefined,
      },
    ],
  };
}

export const gradingAttempts: GradingAttempt[] = [
  attempt(1, "ph-3", "course", "course-1", "แบบทดสอบท้ายคอร์ส: การดูแลผู้ป่วยเบาหวานสำหรับเภสัชกร", 0, "pending"),
  attempt(2, "ph-7", "course", "course-2", "แบบทดสอบท้ายคอร์ส: ยาลดความดันโลหิต", 1, "pending"),
  attempt(3, "ph-12", "article", "art-4", "แบบทดสอบบทความ: การใช้ยาปฏิชีวนะอย่างสมเหตุผลในเด็ก", 1, "pending"),
  attempt(4, "ph-18", "course", "course-6", "แบบทดสอบท้ายคอร์ส: Antibiotic Stewardship & AMR", 2, "pending"),
  attempt(5, "ph-9", "course", "course-4", "แบบทดสอบท้ายคอร์ส: กฎหมายเภสัชกรรม 2026", 5, "graded"),
];

// ---------- Weekly revenue for dashboard ----------
export const weeklyRevenue = Array.from({ length: 7 }, (_, i) => {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - (6 - i));
  return {
    label: d.toLocaleDateString("th-TH", { weekday: "short" }),
    amount: int(4, 28) * 500,
  };
});

export const monthlyRevenue = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."].map((label, i) => ({
  label,
  amount: i === 11 ? int(60, 90) * 1000 : int(120, 380) * 1000,
}));

// ---------- CPE settings ----------
export const cpeSettings: CpeSettings = {
  targetCredits: 100,
  cycleYears: 5,
  firstCycleStartYear: 2015,
  minPerYear: 10,
  warnMonthsBeforeEnd: 12,
  reportWithinDays: 30,
  requireActivityCode: true,
};

// ---------- Course announcements ----------
export const announcements: Announcement[] = [
  {
    id: "an-1",
    courseId: "course-1",
    title: "อัปเดตเอกสารประกอบการเรียน",
    body: "เอกสารสไลด์บทที่ 1 ปรับปรุงตามแนวทางเวชปฏิบัติฉบับล่าสุดแล้ว ดาวน์โหลดได้ที่บทเรียนบทที่ 1",
    pinned: true,
    emailed: true,
    author: "admin",
    createdAt: daysAgo(3),
  },
  {
    id: "an-2",
    courseId: "course-1",
    title: "ข้อสอบท้ายคอร์สทำซ้ำได้",
    body: "ถ้าทำแบบทดสอบท้ายคอร์สไม่ผ่าน สามารถทำซ้ำได้อีก 1 ครั้ง ระบบนับคะแนนครั้งที่ดีที่สุด",
    pinned: false,
    emailed: false,
    author: "admin",
    createdAt: daysAgo(12),
  },
];

// ---------- Certificate templates ----------
export const certificateTemplates: CertificateTemplate[] = [
  {
    id: "ct-1",
    name: "แม่แบบหลัก — Pharmacy Academy",
    orientation: "landscape",
    heading: "ประกาศนียบัตร",
    intro: "สภาเภสัชกรรม ขอมอบประกาศนียบัตรฉบับนี้เพื่อแสดงว่า",
    body: "ได้ผ่านการอบรมหลักสูตร “{course}”\nเมื่อวันที่ {date}",
    accent: "#737300",
    showLogo: true,
    showCredits: true,
    showQr: true,
    signers: [{ name: "ภก.ตัวอย่าง ลงนาม", position: "นายกสภาเภสัชกรรม" }],
    isDefault: true,
    updatedAt: daysAgo(30),
  },
  {
    id: "ct-2",
    name: "หลักสูตรร่วมกับวิทยาลัย (2 ลายเซ็น)",
    orientation: "landscape",
    heading: "วุฒิบัตรการอบรม",
    intro: "ขอรับรองว่า",
    body: "ได้สำเร็จการอบรม “{course}”\nเมื่อวันที่ {date}",
    accent: "#3b6b9a",
    showLogo: true,
    showCredits: true,
    showQr: true,
    signers: [
      { name: "ภก.ตัวอย่าง ลงนาม", position: "นายกสภาเภสัชกรรม" },
      { name: "ภญ.ตัวอย่าง ผู้อำนวยการ", position: "ผู้อำนวยการหลักสูตร" },
    ],
    isDefault: false,
    updatedAt: daysAgo(90),
  },
];

// ---------- Learner-side records (หน้าบ้านเขียน) ----------
export const lessonProgress: LessonProgress[] = [];
export const examAttempts: ExamAttempt[] = [];
