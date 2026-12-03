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
