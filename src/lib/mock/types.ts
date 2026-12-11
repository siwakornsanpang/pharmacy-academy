// ==========================================
// Mock domain types — อิงฟังก์ชันจาก Showrdowr/backoffice
// ผู้ใช้มีแค่ "เภสัชกร" (ผู้ดูแล = ใครก็ตามที่เข้าระบบ backoffice ได้)
// ==========================================

export type Status = "draft" | "published" | "archived";
export type CreditType = "CPE" | "CME" | "none";
export type QuestionType = "MULTIPLE_CHOICE" | "TRUE_FALSE" | "FREE_TEXT";

export interface Pharmacist {
  id: string;
  name: string;
  license: string; // เลข ภ.
  email: string;
  phone: string;
  workplace: string;
  status: "active" | "inactive";
  joinedAt: string;
  lastLoginAt: string;
}

/** กฎ CPE (อิงข้อบังคับสภาเภสัชกรรมว่าด้วยการศึกษาต่อเนื่อง พ.ศ. 2559 — ต้องยืนยันค่าปัจจุบันกับ ศศภ.) */
export interface CpeSettings {
  targetCredits: number; // หน่วยกิตที่ต้องสะสมต่อรอบ (100)
  cycleYears: number; // ความยาวรอบ (5 ปี)
  firstCycleStartYear: number; // ปีเริ่มรอบแรก ค.ศ. (2015 = พ.ศ. 2558) — รอบเดียวกันทั้งประเทศ
  minPerYear: number; // ขั้นต่ำต่อปี (10)
  warnMonthsBeforeEnd: number; // เตือนเมื่อรอบใกล้หมดภายในกี่เดือน
  reportWithinDays: number; // ต้องส่งรายงานภายในกี่วันหลังออกหน่วยกิต (ค่าตั้งเองใน mockup)
  requireActivityCode: boolean; // คอร์ส/บทความ CPE ต้องมีรหัสกิจกรรมของปีปัจจุบันก่อนเผยแพร่
}

/** รหัสกิจกรรม (Conference Code) ที่ ศศภ. ออกให้ — มีปีกำกับ ต้องขอใหม่ทุกปีสำหรับคอร์สที่เปิดต่อเนื่อง */
export interface ActivityCode {
  year: number; // ค.ศ.
  code: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  subcategories: { id: string; name: string }[];
}

export interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options: Option[];
  score: number;
  /** ใช้กับคำถามระหว่างวิดีโอ: วินาทีที่คำถามเด้งขึ้น */
  atSeconds?: number;
}

export interface QuizSettings {
  passPercent: number;
  maxAttempts: number | null; // null = ไม่จำกัด
  timeLimitMinutes: number | null;
  questions: Question[];
  /** ทำหลายครั้งแล้วนับคะแนนครั้งไหน (ไม่ระบุ = ครั้งที่ดีที่สุด) */
  gradingMethod?: GradingMethod;
  /** สลับลำดับข้อ / สลับตัวเลือก ให้แต่ละคนเห็นไม่เหมือนกัน (ไม่ระบุ = ปิด) */
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
}

export type GradingMethod = "highest" | "last" | "average" | "first";

export interface LessonDocument {
  id: string;
  name: string;
  sizeKb: number;
}

export type LessonType = "video" | "article" | "link";
export type LinkKind = "zoom" | "youtube" | "drive" | "form" | "other";

export interface Lesson {
  id: string;
  /** ประเภทบทเรียน: วิดีโอ (ค่าเริ่มต้น) หรือบทความให้อ่าน */
  type?: LessonType;
  title: string;
  description: string;
  videoId: string | null;
  /** บทความที่ดึงมาจากเมนูบทความ (ลิงก์ — แก้ที่บทความต้นฉบับแล้วบทเรียนเปลี่ยนตาม) */
  articleId?: string | null;
  /** เนื้อหาที่เขียนเองในบทเรียน (HTML) — ใช้เมื่อ type = "article" และไม่ได้ดึงจากบทความ */
  content?: string;
  readMinutes?: number;
  /** บทเรียนแบบลิงก์ (type = "link") */
  url?: string;
  linkKind?: LinkKind;
  /** คลาสสด / นัดหมาย (เช่น Zoom) — วันเวลาเริ่มและสิ้นสุด */
  liveStartAt?: string | null;
  liveEndAt?: string | null;
  /** นับว่าจบบทเมื่อ: กดเปิดลิงก์ / เจ้าหน้าที่ยืนยันการเข้าร่วม */
  linkCompletion?: "click" | "manual";
  /** กติกาวิดีโอ (บทวิดีโอ) — ไม่ระบุ = ใช้ค่าเริ่มต้น (ดูครบ 100%, ห้ามกรอข้าม, ดูต่อจากจุดเดิม) */
  minWatchPercent?: number;
  preventSkip?: boolean;
  resumePlayback?: boolean;
  documents: LessonDocument[];
  videoQuestions: Question[];
  quiz: QuizSettings | null;
}

export interface Course {
  id: string;
  title: string;
  /** เรียนตามลำดับ: ต้องจบบทก่อนหน้าจึงเปิดบทถัดไป และต้องจบทุกบทจึงทำข้อสอบท้ายคอร์สได้ (ไม่ระบุ = เปิด) */
  sequential?: boolean;
  /** กลุ่มคอร์สเดียวกันที่เปิดหลายรุ่น และเลขรุ่น */
  seriesId?: string;
  batch?: number;
  /** แม่แบบใบประกาศที่ใช้ (ไม่ระบุ = แม่แบบหลัก) */
  certificateTemplateId?: string;
  summary: string;
  details: string;
  categoryId: string;
  subcategoryId: string | null;
  tags: string[];
  instructor: string;
  language: string;
  level: "ALL" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  price: number; // 0 = ฟรี
  creditType: CreditType;
  credits: number;
  activityCodes: ActivityCode[];
  previewVideoId: string | null;
  maxStudents: number | null;
  enrollDeadline: string | null;
  endAt: string | null;
  hasCertificate: boolean;
  status: Status;
  cover: string; // สีปก (mock)
  enrollments: number;
  completions: number;
  rating: number;
  revenue: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  lessons: Lesson[];
  exam: QuizSettings | null;
}

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  categoryId: string;
  tags: string[];
  author: string;
  cover: string;
  status: Status;
  price: number;
  creditType: CreditType;
  credits: number;
  activityCodes: ActivityCode[];
  readMinutes: number;
  views: number;
  testTakers: number;
  passed: number;
  createdAt: string;
  publishedAt: string | null;
  test: QuizSettings | null;
}

export type VideoStatus = "PROCESSING" | "READY" | "FAILED";

export interface Video {
  id: string;
  name: string;
  categoryId: string;
  courseId: string | null;
  durationSec: number;
  status: VideoStatus;
  provider: "VIMEO";
  resourceId: string;
  createdAt: string;
}

export interface GradingAnswer {
  id: string;
  questionText: string;
  type: QuestionType;
  options?: Option[];
  answerText: string;
  maxScore: number;
  autoScore?: number; // ข้อที่ตรวจอัตโนมัติแล้ว
  score?: number;
  feedback?: string;
  modelAnswer?: string;
}

export interface GradingAttempt {
  id: string;
  pharmacistId: string;
  source: "course" | "article";
  refId: string;
  title: string;
  passPercent: number;
  submittedAt: string;
  status: "pending" | "graded";
  gradedAt?: string;
  answers: GradingAnswer[];
}

export interface Enrollment {
  id: string;
  pharmacistId: string;
  kind: "course" | "article";
  refId: string;
  progress: number; // %
  watchPercent: number;
  completed: boolean;
  enrolledAt: string;
  completedAt: string | null;
  certificateCode: string | null;
  // ที่มาของสิทธิ์เรียน: ซื้อ/สมัครเอง หรือเจ้าหน้าที่ให้สิทธิ์จากหลังบ้าน (ไม่มี = ซื้อ/สมัครเอง)
  source?: "self" | "manual";
  grantReason?: GrantReason;
  grantedBy?: string;
  grantNote?: string;
  accessUntil?: string | null; // วันหมดสิทธิ์เรียน (null = ตามวันสิ้นสุดคอร์ส)
  revokedAt?: string | null;
}

export type GrantReason = "free" | "offline_payment" | "organization" | "fix";

export interface CreditRecord {
  id: string;
  pharmacistId: string;
  type: "CPE" | "CME";
  source: "course" | "article";
  refId: string;
  refTitle: string;
  credits: number;
  activityCode: string; // รหัสกิจกรรมของปีที่ได้รับหน่วยกิต
  earnedAt: string;
  reportStatus: "pending" | "submitted";
}

export type OrderStatus = "PENDING" | "PAID" | "CANCELLED" | "REFUNDED";
export type PayMethod = "credit_card" | "promptpay" | "bank_transfer";

export interface OrderItem {
  kind: "course" | "article";
  refId: string;
  title: string;
  price: number;
}

export interface Order {
  id: string;
  orderNo: string;
  pharmacistId: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  total: number;
  method: PayMethod;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
  /** ขอใบกำกับภาษี (หน้าบ้าน) */
  taxInvoice?: { name: string; taxId: string; address: string } | null;
  /** ชื่อไฟล์สลิป (โอนเงิน) */
  slipName?: string | null;
}

export interface Transaction {
  id: string;
  ref: string;
  orderId: string;
  gateway: string;
  method: PayMethod;
  amount: number;
  status: "SUCCESS" | "PENDING" | "FAIL";
  createdAt: string;
}

export interface RefundRequest {
  id: string;
  orderId: string;
  pharmacistId: string;
  itemTitle: string;
  amount: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestedAt: string;
  decidedAt: string | null;
  note: string;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  type: "PERCENT" | "FIXED";
  value: number;
  usageLimit: number;
  perUserLimit: number;
  minOrder: number;
  startAt: string;
  endAt: string;
  active: boolean;
  scope: "all" | "courses" | "categories";
  courseIds: string[];
  categoryIds: string[];
  used: number;
}

/** ประกาศในคอร์ส — แจ้งผู้เรียนเฉพาะคอร์สนั้น */
export interface Announcement {
  id: string;
  courseId: string;
  title: string;
  body: string;
  pinned: boolean;
  emailed: boolean;
  author: string;
  createdAt: string;
}

/** แม่แบบใบประกาศนียบัตร */
export interface CertificateTemplate {
  id: string;
  name: string;
  orientation: "landscape" | "portrait";
  heading: string; // เช่น "ประกาศนียบัตร"
  intro: string; // เช่น "ขอมอบประกาศนียบัตรฉบับนี้เพื่อแสดงว่า"
  body: string; // ข้อความหลัง ชื่อผู้เรียน — ใช้ {course} {date} {credits} {code}
  accent: string; // สีกรอบ/หัวข้อ
  showLogo: boolean;
  showCredits: boolean;
  showQr: boolean;
  signers: { name: string; position: string }[];
  isDefault: boolean;
  updatedAt: string;
}

/** ความคืบหน้ารายบทของผู้เรียน (หน้าบ้านบันทึก หลังบ้านอ่านไปแสดงในแท็บความคืบหน้า) */
export interface LessonProgress {
  id: string; // `${enrollmentId}:${lessonId}`
  enrollmentId: string;
  lessonId: string;
  maxWatchedSec: number; // ดูไกลสุดถึงวินาทีไหน (ใช้กับห้ามกรอ)
  lastPositionSec: number; // ดูต่อจากจุดเดิม
  contentDone: boolean; // ดู/อ่าน/เปิดลิงก์ครบตามกติกาแล้ว
  quizPassed: boolean;
  quizAttempts: number;
  quizBestPercent: number | null;
  videoAnswers: Record<string, string>; // questionId → optionId หรือข้อความ
  completed: boolean; // จบบท (เนื้อหาครบ + ผ่านคำถามท้ายบทถ้ามี)
  updatedAt: string;
}

/** การทำข้อสอบท้ายคอร์สแต่ละครั้ง */
export interface ExamAttempt {
  id: string;
  enrollmentId: string;
  courseId: string;
  pharmacistId: string;
  score: number;
  max: number;
  percent: number;
  status: "passed" | "failed" | "pending_grading";
  submittedAt: string;
}
