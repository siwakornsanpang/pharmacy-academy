"use client";

const KEY = "pa_mock_staff";

export interface MockStaff {
  username: string;
  displayName: string;
}

export function getStaff(): MockStaff | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as MockStaff) : null;
}

export function loginMock(username: string) {
  const staff: MockStaff = { username: username || "admin", displayName: username || "Administrator" };
  sessionStorage.setItem(KEY, JSON.stringify(staff));
  return staff;
}

export function logoutMock() {
  sessionStorage.removeItem(KEY);
}
