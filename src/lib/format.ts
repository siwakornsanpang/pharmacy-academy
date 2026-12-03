export const baht = (n: number) => `฿${n.toLocaleString("th-TH", { maximumFractionDigits: 0 })}`;
export const num = (n: number) => n.toLocaleString("th-TH");

export function dateTh(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function toDateInput(iso: string | null | undefined) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function duration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export function parseDuration(text: string): number {
  const parts = text.split(":").map((p) => Number(p.trim()) || 0);
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

export const STATUS_LABEL = { draft: "ฉบับร่าง", published: "เผยแพร่", archived: "เก็บถาวร" } as const;
export const STATUS_TONE = { draft: "warning", published: "success", archived: "muted" } as const;

export const QTYPE_LABEL = {
  MULTIPLE_CHOICE: "ปรนัย",
  TRUE_FALSE: "ถูก / ผิด",
  FREE_TEXT: "เขียนตอบ",
} as const;

export const METHOD_LABEL = {
  credit_card: "บัตรเครดิต",
  promptpay: "PromptPay",
  bank_transfer: "โอนเงิน (แนบสลิป)",
} as const;

export const ORDER_STATUS = {
  PENDING: { label: "รอชำระ", tone: "warning" },
  PAID: { label: "ชำระแล้ว", tone: "success" },
  CANCELLED: { label: "ยกเลิก", tone: "muted" },
  REFUNDED: { label: "คืนเงินแล้ว", tone: "danger" },
} as const;

export const GRANT_REASON = {
  free: "ให้เรียนฟรี (วิทยากร / กรรมการ / ทุน)",
  offline_payment: "ชำระนอกระบบ (โอน / เงินสด)",
  organization: "หน่วยงานชำระให้ (อบรมกลุ่ม)",
  fix: "แก้ปัญหาให้ผู้เรียน",
} as const;

export const GRANT_REASON_SHORT = {
  free: "ให้ฟรี",
  offline_payment: "ชำระนอกระบบ",
  organization: "หน่วยงานชำระ",
  fix: "แก้ปัญหา",
} as const;
