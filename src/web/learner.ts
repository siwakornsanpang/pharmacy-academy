"use client";

// ตรรกะฝั่งผู้เรียน (mockup) — เขียนลง mock store ชุดเดียวกับหลังบ้าน
// ทุกอย่างที่ผู้เรียนทำ (ลงทะเบียน จ่ายเงิน เรียน สอบ) จึงไปโผล่ในหลังบ้านทันที
import type { Coupon, Course, Enrollment, ExamAttempt, GradingAttempt, LessonProgress, Order, PayMethod, Pharmacist, Question, QuizSettings } from "@/lib/mock/types";
import { getCollection, newId, setCollection } from "@/lib/store";
import { codeForYear } from "@/lib/mock/data";
import { isSequential, videoRules } from "@/lib/rules";

const now = () => new Date().toISOString();

export function activeEnrollment(enrollments: Enrollment[], memberId: string | undefined, courseId: string) {
  if (!memberId) return null;
  return enrollments.find((e) => e.kind === "course" && e.refId === courseId && e.pharmacistId === memberId && !e.revokedAt) ?? null;
}

export function pendingOrder(orders: Order[], memberId: string | undefined, courseId: string) {
  if (!memberId) return null;
  return orders.find((o) => o.pharmacistId === memberId && o.status === "PENDING" && o.items.some((i) => i.refId === courseId)) ?? null;
}

// ---------------------------------------------------------------
// ลงทะเบียน / ชำระเงิน
// ---------------------------------------------------------------
export function createEnrollment(memberId: string, course: Course): Enrollment {
  const e: Enrollment = {
    id: newId("en"),
    pharmacistId: memberId,
    kind: "course",
    refId: course.id,
    progress: 0,
    watchPercent: 0,
    completed: false,
    enrolledAt: now(),
    completedAt: null,
    certificateCode: null,
    source: "self",
    accessUntil: null,
    revokedAt: null,
  };
  setCollection("enrollments", [e, ...getCollection("enrollments")]);
  setCollection("courses", getCollection("courses").map((c) => (c.id === course.id ? { ...c, enrollments: c.enrollments + 1 } : c)));
  return e;
}

export function validateCoupon(code: string, course: Course): { ok: true; coupon: Coupon; discount: number } | { ok: false; message: string } {
  const c = getCollection("coupons").find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
  if (!c) return { ok: false, message: "ไม่พบคูปองนี้" };
  const t = now();
  if (!c.active) return { ok: false, message: "คูปองนี้ปิดใช้งานแล้ว" };
  if (c.startAt > t) return { ok: false, message: "คูปองนี้ยังไม่เริ่มใช้" };
  if (c.endAt < t) return { ok: false, message: "คูปองนี้หมดอายุแล้ว" };
  if (c.used >= c.usageLimit) return { ok: false, message: "คูปองนี้ถูกใช้ครบสิทธิ์แล้ว" };
  if (c.scope === "courses" && !c.courseIds.includes(course.id)) return { ok: false, message: "คูปองนี้ใช้กับคอร์สนี้ไม่ได้" };
  if (c.scope === "categories" && !c.categoryIds.includes(course.categoryId)) return { ok: false, message: "คูปองนี้ใช้กับหมวดของคอร์สนี้ไม่ได้" };
  if (course.price < c.minOrder) return { ok: false, message: `ต้องมียอดสั่งซื้อขั้นต่ำ ${c.minOrder.toLocaleString()} บาท` };
  const discount = Math.min(course.price, c.type === "PERCENT" ? Math.round((course.price * c.value) / 100) : c.value);
  return { ok: true, coupon: c, discount };
}

export interface CheckoutInput {
  method: PayMethod;
  coupon: Coupon | null;
  discount: number;
  taxInvoice: Order["taxInvoice"];
  slipName: string | null;
}

/** สร้างคำสั่งซื้อ: บัตร/PromptPay = ชำระสำเร็จทันที (จำลอง), โอนเงิน = รอเจ้าหน้าที่ตรวจสลิป */
export function checkout(member: Pharmacist, course: Course, input: CheckoutInput): Order {
  const orders = getCollection("orders");
  const paid = input.method !== "bank_transfer";
  const total = Math.max(0, course.price - input.discount);
  const order: Order = {
    id: newId("ord"),
    orderNo: `PA${new Date().getFullYear()}${String(Date.now()).slice(-6)}`,
    pharmacistId: member.id,
    items: [{ kind: "course", refId: course.id, title: course.title, price: course.price }],
    subtotal: course.price,
    discount: input.discount,
    couponCode: input.coupon?.code ?? null,
    total,
    method: input.method,
    status: paid ? "PAID" : "PENDING",
    createdAt: now(),
    paidAt: paid ? now() : null,
    taxInvoice: input.taxInvoice,
    slipName: input.slipName,
  };
  setCollection("orders", [order, ...orders]);
  setCollection("transactions", [
    {
      id: newId("tx"),
      ref: `TXN${String(Date.now()).slice(-8)}`,
      orderId: order.id,
      gateway: input.method === "bank_transfer" ? "Manual (สลิป)" : "2C2P",
      method: input.method,
      amount: total,
      status: paid ? "SUCCESS" : "PENDING",
      createdAt: now(),
    },
    ...getCollection("transactions"),
  ]);
  if (input.coupon) setCollection("coupons", getCollection("coupons").map((c) => (c.id === input.coupon!.id ? { ...c, used: c.used + 1 } : c)));
  if (paid) {
    createEnrollment(member.id, course);
    setCollection("courses", getCollection("courses").map((c) => (c.id === course.id ? { ...c, revenue: c.revenue + total } : c)));
  }
  return order;
}

// ---------------------------------------------------------------
// ความคืบหน้ารายบท
// ---------------------------------------------------------------
export const progressId = (enrollmentId: string, lessonId: string) => `${enrollmentId}:${lessonId}`;

export function blankProgress(enrollmentId: string, lessonId: string): LessonProgress {
  return {
    id: progressId(enrollmentId, lessonId),
    enrollmentId,
    lessonId,
    maxWatchedSec: 0,
    lastPositionSec: 0,
    contentDone: false,
    quizPassed: false,
    quizAttempts: 0,
    quizBestPercent: null,
    videoAnswers: {},
    completed: false,
    updatedAt: now(),
  };
}

export function saveProgress(course: Course, enrollment: Enrollment, lessonId: string, patch: Partial<LessonProgress>) {
  const list = getCollection("lessonProgress");
  const id = progressId(enrollment.id, lessonId);
  const cur = list.find((p) => p.id === id) ?? blankProgress(enrollment.id, lessonId);
  const lesson = course.lessons.find((l) => l.id === lessonId);
  const next = { ...cur, ...patch, updatedAt: now() };
  // จบบท = เนื้อหาครบ และ (ไม่มีคำถามท้ายบท หรือผ่านแล้ว)
  next.completed = next.contentDone && (!lesson?.quiz?.questions.length || next.quizPassed);
  setCollection("lessonProgress", list.some((p) => p.id === id) ? list.map((p) => (p.id === id ? next : p)) : [...list, next]);
  recomputeEnrollment(course, enrollment.id);
  return next;
}

/** % ความคืบหน้า = บทที่จบ + ข้อสอบท้ายคอร์ส (นับเป็น 1 หน่วย) */
export function recomputeEnrollment(course: Course, enrollmentId: string) {
  const prog = getCollection("lessonProgress").filter((p) => p.enrollmentId === enrollmentId);
  const done = course.lessons.filter((l) => prog.find((p) => p.lessonId === l.id)?.completed).length;
  const attempts = getCollection("examAttempts").filter((a) => a.enrollmentId === enrollmentId);
  const examDone = attempts.some((a) => a.status === "passed");
  const units = course.lessons.length + (course.exam ? 1 : 0);
  const pct = units ? Math.round(((done + (examDone ? 1 : 0)) / units) * 100) : 0;
  setCollection("enrollments", getCollection("enrollments").map((e) => (e.id === enrollmentId ? { ...e, progress: e.completed ? 100 : Math.min(pct, 99) } : e)));
}

export type LessonStatus = "done" | "current" | "open" | "locked";

export function lessonStatuses(course: Course, progress: LessonProgress[]): LessonStatus[] {
  const seq = isSequential(course);
  let firstOpenFound = false;
  return course.lessons.map((l, i) => {
    const p = progress.find((x) => x.lessonId === l.id);
    if (p?.completed) return "done";
    const prevDone = i === 0 || Boolean(progress.find((x) => x.lessonId === course.lessons[i - 1].id)?.completed);
    if (seq && !prevDone) return "locked";
    if (!firstOpenFound) {
      firstOpenFound = true;
      return "current";
    }
    return "open";
  });
}

export function allLessonsDone(course: Course, progress: LessonProgress[]) {
  return course.lessons.length > 0 && course.lessons.every((l) => progress.find((p) => p.lessonId === l.id)?.completed);
}

// ---------------------------------------------------------------
// ตรวจคำตอบ
// ---------------------------------------------------------------
export function scoreQuiz(questions: Question[], answers: Record<string, string>) {
  let score = 0;
  let max = 0;
  let pendingFree = 0;
  for (const q of questions) {
    max += q.score;
    if (q.type === "FREE_TEXT") {
      if ((answers[q.id] ?? "").trim()) pendingFree += 1;
      continue;
    }
    const correct = q.options.find((o) => o.isCorrect)?.id;
    if (answers[q.id] && answers[q.id] === correct) score += q.score;
  }
  return { score, max, pendingFree };
}

/** คะแนนที่ใช้ตัดสินตามวิธีนับ (สูงสุด / ล่าสุด / แรก / เฉลี่ย) */
export function finalPercent(quiz: QuizSettings, percents: number[]) {
  if (!percents.length) return null;
  switch (quiz.gradingMethod ?? "highest") {
    case "last":
      return percents[percents.length - 1];
    case "first":
      return percents[0];
    case "average":
      return Math.round(percents.reduce((a, b) => a + b, 0) / percents.length);
    default:
      return Math.max(...percents);
  }
}

/** ส่งข้อสอบท้ายคอร์ส */
export function submitExam(member: Pharmacist, course: Course, enrollment: Enrollment, answers: Record<string, string>): ExamAttempt {
  const exam = course.exam!;
  const { score, max, pendingFree } = scoreQuiz(exam.questions, answers);
  const percent = max ? Math.round((score / max) * 100) : 0;
  let status: ExamAttempt["status"] = percent >= exam.passPercent ? "passed" : "failed";
  if (pendingFree > 0) {
    // มีข้อเขียน → ส่งเข้าคิวตรวจข้อสอบของหลังบ้าน
    status = "pending_grading";
    const ga: GradingAttempt = {
      id: newId("att"),
      pharmacistId: member.id,
      source: "course",
      refId: course.id,
      title: `แบบทดสอบท้ายคอร์ส: ${course.title}`,
      passPercent: exam.passPercent,
      submittedAt: now(),
      status: "pending",
      answers: exam.questions.map((q) => ({
        id: newId("ans"),
        questionText: q.text,
        type: q.type,
        options: q.options,
        answerText: answers[q.id] ?? "",
        maxScore: q.score,
        autoScore: q.type === "FREE_TEXT" ? undefined : answers[q.id] === q.options.find((o) => o.isCorrect)?.id ? q.score : 0,
      })),
    };
    setCollection("gradingAttempts", [ga, ...getCollection("gradingAttempts")]);
  }
  const attempt: ExamAttempt = { id: newId("ex"), enrollmentId: enrollment.id, courseId: course.id, pharmacistId: member.id, score, max, percent, status, submittedAt: now() };
  const all = [...getCollection("examAttempts"), attempt];
  setCollection("examAttempts", all);

  // ตัดสินผลรวมตามวิธีนับคะแนน (เฉพาะครั้งที่ตรวจเสร็จแล้ว)
  const graded = all.filter((a) => a.enrollmentId === enrollment.id && a.status !== "pending_grading").map((a) => a.percent);
  const fp = finalPercent(exam, graded);
  if (fp != null && fp >= exam.passPercent) completeCourse(member, course, enrollment.id);
  else recomputeEnrollment(course, enrollment.id);
  return attempt;
}

/** จบคอร์ส: ออกใบประกาศ + หน่วยกิต CPE (รหัสกิจกรรมของปีที่จบ) */
export function completeCourse(member: Pharmacist, course: Course, enrollmentId: string) {
  const enrollments = getCollection("enrollments");
  const e = enrollments.find((x) => x.id === enrollmentId);
  if (!e || e.completed) return;
  const year = new Date().getFullYear();
  const code = course.hasCertificate ? `PA-${year}-${String(Date.now()).slice(-5)}` : null;
  setCollection(
    "enrollments",
    enrollments.map((x) => (x.id === enrollmentId ? { ...x, completed: true, completedAt: now(), progress: 100, watchPercent: 100, certificateCode: code } : x)),
  );
  setCollection("courses", getCollection("courses").map((c) => (c.id === course.id ? { ...c, completions: c.completions + 1 } : c)));
  if (course.creditType === "CPE" && course.credits > 0) {
    setCollection("creditRecords", [
      {
        id: newId("cr"),
        pharmacistId: member.id,
        type: "CPE",
        source: "course",
        refId: course.id,
        refTitle: course.title,
        credits: course.credits,
        activityCode: codeForYear(course.activityCodes, year) ?? "",
        earnedAt: now(),
        reportStatus: "pending",
      },
      ...getCollection("creditRecords"),
    ]);
  }
}

export function examUnlocked(course: Course, progress: LessonProgress[]) {
  return !isSequential(course) || allLessonsDone(course, progress);
}

export function videoDoneThreshold(l: Course["lessons"][number], durationSec: number) {
  return Math.floor((durationSec * videoRules(l).minWatchPercent) / 100);
}

// ---------------------------------------------------------------
// เชื่อมกับการกระทำของเจ้าหน้าที่ในหลังบ้าน
// ---------------------------------------------------------------
/** เจ้าหน้าที่ยืนยันการโอน → เปิดสิทธิ์เรียนให้ผู้ซื้อ */
export function grantFromOrder(orderId: string) {
  const o = getCollection("orders").find((x) => x.id === orderId);
  if (!o) return;
  for (const item of o.items.filter((i) => i.kind === "course")) {
    const course = getCollection("courses").find((c) => c.id === item.refId);
    if (!course) continue;
    if (!activeEnrollment(getCollection("enrollments"), o.pharmacistId, course.id)) createEnrollment(o.pharmacistId, course);
    setCollection("courses", getCollection("courses").map((c) => (c.id === course.id ? { ...c, revenue: c.revenue + o.total } : c)));
  }
}

/** อนุมัติคืนเงิน → ถอนสิทธิ์เรียนของคำสั่งซื้อนั้น */
export function revokeForOrder(orderId: string) {
  const o = getCollection("orders").find((x) => x.id === orderId);
  if (!o) return;
  const ids = o.items.map((i) => i.refId);
  setCollection(
    "enrollments",
    getCollection("enrollments").map((e) => (e.pharmacistId === o.pharmacistId && ids.includes(e.refId) && !e.revokedAt && !e.completed ? { ...e, revokedAt: now() } : e)),
  );
}

/** เจ้าหน้าที่ตรวจข้อเขียนเสร็จ → อัปเดตผลสอบของผู้เรียน และจบคอร์สถ้าผ่าน */
export function applyGradingResult(ga: GradingAttempt, score: number, max: number) {
  if (ga.source !== "course") return;
  const course = getCollection("courses").find((c) => c.id === ga.refId);
  const member = getCollection("pharmacists").find((p) => p.id === ga.pharmacistId);
  const e = course ? activeEnrollment(getCollection("enrollments"), ga.pharmacistId, course.id) : null;
  if (!course || !member || !e || !course.exam) return;
  const attempts = getCollection("examAttempts");
  const pending = attempts.filter((a) => a.enrollmentId === e.id && a.status === "pending_grading").pop();
  if (!pending) return;
  const percent = max ? Math.round((score / max) * 100) : 0;
  const status = percent >= course.exam.passPercent ? "passed" : "failed";
  setCollection("examAttempts", attempts.map((a) => (a.id === pending.id ? { ...a, score, max, percent, status } : a)));
  const graded = getCollection("examAttempts").filter((a) => a.enrollmentId === e.id && a.status !== "pending_grading").map((a) => a.percent);
  const fp = finalPercent(course.exam, graded);
  if (fp != null && fp >= course.exam.passPercent) completeCourse(member, course, e.id);
  else recomputeEnrollment(course, e.id);
}

// ---------------------------------------------------------------
// การชำระเงินของผู้เรียน: ยกเลิกคำสั่งซื้อที่รอตรวจสอบ / ขอคืนเงิน
// ---------------------------------------------------------------
/** เงื่อนไขขอคืนเงิน: ชำระแล้ว เรียนไม่เกิน 50% ยังไม่จบ และยังไม่เคยขอ */
export function refundEligibility(order: Order): { ok: true } | { ok: false; reason: string } {
  if (order.status !== "PAID") return { ok: false, reason: "ขอคืนเงินได้เฉพาะคำสั่งซื้อที่ชำระแล้ว" };
  if (order.total <= 0) return { ok: false, reason: "คำสั่งซื้อนี้ไม่มียอดชำระ" };
  const existing = getCollection("refundRequests").find((r) => r.orderId === order.id && r.status !== "REJECTED");
  if (existing) return { ok: false, reason: existing.status === "PENDING" ? "ส่งคำขอคืนเงินแล้ว รอเจ้าหน้าที่พิจารณา" : "คืนเงินแล้ว" };
  const item = order.items[0];
  const e = item ? activeEnrollment(getCollection("enrollments"), order.pharmacistId, item.refId) : null;
  if (e?.completed) return { ok: false, reason: "เรียนจบคอร์สแล้ว ขอคืนเงินไม่ได้" };
  if (e && e.progress > 50) return { ok: false, reason: `เรียนไปแล้ว ${e.progress}% (ขอคืนได้เมื่อเรียนไม่เกิน 50%)` };
  return { ok: true };
}

export function requestRefund(order: Order, reason: string) {
  setCollection("refundRequests", [
    {
      id: newId("rf"),
      orderId: order.id,
      pharmacistId: order.pharmacistId,
      itemTitle: order.items.map((i) => i.title).join(", "),
      amount: order.total,
      reason,
      status: "PENDING",
      requestedAt: now(),
      decidedAt: null,
      note: "",
    },
    ...getCollection("refundRequests"),
  ]);
}

/** ผู้เรียนยกเลิกคำสั่งซื้อแบบโอนเงินที่ยังรอตรวจสอบ */
export function cancelPendingOrder(orderId: string) {
  setCollection("orders", getCollection("orders").map((o) => (o.id === orderId && o.status === "PENDING" ? { ...o, status: "CANCELLED" } : o)));
  setCollection("transactions", getCollection("transactions").map((t) => (t.orderId === orderId && t.status === "PENDING" ? { ...t, status: "FAIL" } : t)));
}
