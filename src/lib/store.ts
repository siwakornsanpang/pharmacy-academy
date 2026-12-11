"use client";

import { useCallback, useSyncExternalStore } from "react";
import * as seed from "./mock/data";
import type {
  Announcement,
  ExamAttempt,
  LessonProgress,
  CertificateTemplate,
  Article,
  Category,
  Coupon,
  Course,
  CpeSettings,
  CreditRecord,
  Enrollment,
  GradingAttempt,
  Order,
  Pharmacist,
  RefundRequest,
  Transaction,
  Video,
} from "./mock/types";

/**
 * Mock store — เก็บใน localStorage เพื่อให้ "สร้าง/แก้ไข" แล้วเห็นผลข้ามหน้า
 * ระบบจริงจะแทนที่ด้วยการเรียก API
 */
export interface Collections {
  pharmacists: Pharmacist[];
  categories: Category[];
  tags: string[];
  videos: Video[];
  courses: Course[];
  articles: Article[];
  enrollments: Enrollment[];
  creditRecords: CreditRecord[];
  orders: Order[];
  transactions: Transaction[];
  refundRequests: RefundRequest[];
  coupons: Coupon[];
  gradingAttempts: GradingAttempt[];
  cpeSettings: CpeSettings;
  announcements: Announcement[];
  certificateTemplates: CertificateTemplate[];
  lessonProgress: LessonProgress[];
  examAttempts: ExamAttempt[];
}

const SEED: Collections = {
  pharmacists: seed.pharmacists,
  categories: seed.categories,
  tags: seed.allTags,
  videos: seed.videos,
  courses: seed.courses,
  articles: seed.articles,
  enrollments: seed.enrollments,
  creditRecords: seed.creditRecords,
  orders: seed.orders,
  transactions: seed.transactions,
  refundRequests: seed.refundRequests,
  coupons: seed.coupons,
  gradingAttempts: seed.gradingAttempts,
  cpeSettings: seed.cpeSettings,
  announcements: seed.announcements,
  certificateTemplates: seed.certificateTemplates,
  lessonProgress: seed.lessonProgress,
  examAttempts: seed.examAttempts,
};

const PREFIX = "pa_mock_v8_";
const cache: Partial<Collections> = {};
const listeners = new Set<() => void>();

function read<K extends keyof Collections>(key: K): Collections[K] {
  if (!(key in cache)) {
    const raw = typeof window !== "undefined" ? localStorage.getItem(PREFIX + key) : null;
    cache[key] = raw ? (JSON.parse(raw) as Collections[K]) : SEED[key];
  }
  return cache[key] as Collections[K];
}

function write<K extends keyof Collections>(key: K, value: Collections[K]) {
  cache[key] = value;
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore<K extends keyof Collections>(key: K) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => SEED[key],
  );
  const set = useCallback(
    (next: Collections[K] | ((prev: Collections[K]) => Collections[K])) => {
      const resolved = typeof next === "function" ? (next as (p: Collections[K]) => Collections[K])(read(key)) : next;
      write(key, resolved);
    },
    [key],
  );
  return [value, set] as const;
}

export function resetMockData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
  (Object.keys(cache) as (keyof Collections)[]).forEach((k) => delete cache[k]);
  listeners.forEach((l) => l());
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** อ่าน/เขียนนอก React (ใช้ในขั้นตอนที่แตะหลาย collection พร้อมกัน เช่น ชำระเงิน จบคอร์ส) */
export function getCollection<K extends keyof Collections>(key: K): Collections[K] {
  return read(key);
}
export function setCollection<K extends keyof Collections>(key: K, value: Collections[K]) {
  write(key, value);
}
