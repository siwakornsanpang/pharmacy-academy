"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Pharmacist } from "@/lib/mock/types";

/**
 * การเข้าสู่ระบบของผู้เรียน (mockup) — ระบบจริงใช้ เลข ภ. + รหัสผ่าน + OTP ของ pharmacy-web
 * เก็บแค่ id เภสัชกรใน localStorage แล้วดึงข้อมูลจาก mock store ชุดเดียวกับหลังบ้าน
 */
const KEY = "pa_mock_member";
const listeners = new Set<() => void>();

export function loginMember(pharmacistId: string) {
  localStorage.setItem(KEY, pharmacistId);
  listeners.forEach((l) => l());
}

export function logoutMember() {
  localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function useAuth() {
  const router = useRouter();
  const [pharmacists] = useStore("pharmacists");
  const [id, setId] = useState<string | null>(null);
  const [authReady, setReady] = useState(false);

  useEffect(() => {
    const read = () => setId(localStorage.getItem(KEY));
    read();
    setReady(true);
    listeners.add(read);
    window.addEventListener("storage", read);
    return () => {
      listeners.delete(read);
      window.removeEventListener("storage", read);
    };
  }, []);

  const member: Pharmacist | null = pharmacists.find((p) => p.id === id) ?? null;
  const logout = useCallback(() => {
    logoutMember();
    router.push("/member-login");
  }, [router]);

  return {
    authReady,
    isLoggedIn: Boolean(member),
    member,
    userName: member?.name ?? "",
    userId: member?.license ?? "",
    logout,
  };
}
