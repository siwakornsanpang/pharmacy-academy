import s from "./academy.module.css";
import type { Order, RefundRequest } from "@/lib/mock/types";

/** สถานะคำสั่งซื้อที่ผู้เรียนเห็น (รวมสถานะคำขอคืนเงิน) */
export function orderStatus(o: Order, refund?: RefundRequest) {
  if (refund?.status === "PENDING") return { label: "รอพิจารณาคืนเงิน", cls: s.badgeAmber };
  if (o.status === "PAID") return { label: "ชำระแล้ว", cls: s.badgeGreen };
  if (o.status === "PENDING") return { label: "รอตรวจสอบการโอน", cls: s.badgeAmber };
  if (o.status === "REFUNDED") return { label: "คืนเงินแล้ว", cls: s.badgeBlue };
  return { label: "ยกเลิก", cls: s.badgeGray };
}
