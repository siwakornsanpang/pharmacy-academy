"use client";

import Swal from "sweetalert2";

const base = {
  confirmButtonColor: "#555b38",
  cancelButtonColor: "#9ca3af",
  confirmButtonText: "ยืนยัน",
  cancelButtonText: "ยกเลิก",
};

export function toast(title: string, icon: "success" | "info" | "warning" | "error" = "success") {
  return Swal.fire({ toast: true, position: "top-end", timer: 1800, showConfirmButton: false, icon, title });
}

export async function confirmDialog(title: string, text?: string, danger = false) {
  const r = await Swal.fire({
    ...base,
    title,
    text,
    icon: danger ? "warning" : "question",
    showCancelButton: true,
    confirmButtonColor: danger ? "#b91c1c" : base.confirmButtonColor,
  });
  return r.isConfirmed;
}

export async function promptText(title: string, placeholder = "", value = "") {
  const r = await Swal.fire({
    ...base,
    title,
    input: "text",
    inputPlaceholder: placeholder,
    inputValue: value,
    showCancelButton: true,
  });
  return r.isConfirmed ? String(r.value ?? "") : null;
}

export function info(title: string, text?: string) {
  return Swal.fire({ ...base, title, text, icon: "info", confirmButtonText: "ตกลง" });
}

/** แจ้งรายการเหตุผล (ข้อความจากระบบเอง ไม่ใช่ input ผู้ใช้) */
export function infoList(title: string, items: string[], footer?: string) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
  const html =
    `<ul style="text-align:left;margin:0 auto;display:inline-block;padding-left:1.2rem;list-style:disc">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` +
    (footer ? `<p style="margin-top:0.8rem;font-size:0.9rem;color:#6b705c">${esc(footer)}</p>` : "");
  return Swal.fire({ ...base, title, html, icon: "warning", confirmButtonText: "ตกลง" });
}
