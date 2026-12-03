"use client";

const KEY = "pa_mock_staff";

export interface MockStaff {
  username: string;
  displayName: string;
}

export function getStaff(): MockStaff | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as MockStaff) : null;
}

export function loginMock(username: string) {
  const staff: MockStaff = { username: username || "admin", displayName: username || "Administrator" };
  localStorage.setItem(KEY, JSON.stringify(staff));
  return staff;
}

export function logoutMock() {
  localStorage.removeItem(KEY);
}
