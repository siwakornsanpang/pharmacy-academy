import {
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  FileText,
  Tags,
  Video,
  Award,
  CreditCard,
  School,
  ClipboardCheck,
  ListVideo,
  PlusCircle,
  Receipt,
  ArrowLeftRight,
  Undo2,
  TicketPercent,
  BarChart3,
  PenLine,
  ScrollText,
} from "lucide-react";
import type { ReactNode } from "react";

export interface MenuItem {
  id: string;
  title: string;
  icon?: ReactNode;
  href?: string;
  submenu?: MenuItem[];
}

export interface BigModule {
  id: string;
  title: string;
  icon: ReactNode;
  href: string;
  pathPrefix: string;
}

export const ACADEMY = "/backoffice/module/academy";

/** หน้า hub มีโมดูลเดียว */
export const BIG_MODULES: BigModule[] = [
  {
    id: "academy",
    title: "Pharmacy Academy",
    icon: <School size={36} strokeWidth={1.6} />,
    href: `${ACADEMY}/dashboard`,
    pathPrefix: ACADEMY,
  },
];

export const ACADEMY_MENU: MenuItem[] = [
  { id: "dashboard", title: "แดชบอร์ด", icon: <LayoutDashboard size={18} />, href: `${ACADEMY}/dashboard` },
  { id: "pharmacists", title: "เภสัชกร", icon: <GraduationCap size={18} />, href: `${ACADEMY}/pharmacists` },
  {
    id: "courses",
    title: "คอร์สเรียน",
    icon: <BookOpen size={18} />,
    submenu: [
      { id: "courses-all", title: "คอร์สทั้งหมด", icon: <ListVideo size={16} />, href: `${ACADEMY}/courses` },
      { id: "courses-new", title: "สร้างคอร์สใหม่", icon: <PlusCircle size={16} />, href: `${ACADEMY}/courses/new` },
      { id: "grading", title: "ตรวจข้อสอบ", icon: <ClipboardCheck size={16} />, href: `${ACADEMY}/grading` },
    ],
  },
  {
    id: "articles",
    title: "บทความ",
    icon: <FileText size={18} />,
    submenu: [
      { id: "articles-all", title: "บทความทั้งหมด", icon: <FileText size={16} />, href: `${ACADEMY}/articles` },
      { id: "articles-new", title: "เขียนบทความ", icon: <PenLine size={16} />, href: `${ACADEMY}/articles/new` },
    ],
  },
  { id: "categories", title: "หมวดหมู่และแท็ก", icon: <Tags size={18} />, href: `${ACADEMY}/categories` },
  { id: "videos", title: "คลังวิดีโอ", icon: <Video size={18} />, href: `${ACADEMY}/videos` },
  { id: "credits", title: "CPE", icon: <Award size={18} />, href: `${ACADEMY}/credits` },
  { id: "certificates", title: "ใบประกาศ", icon: <ScrollText size={18} />, href: `${ACADEMY}/certificates` },
  {
    id: "payments",
    title: "การเงิน",
    icon: <CreditCard size={18} />,
    submenu: [
      { id: "orders", title: "คำสั่งซื้อ", icon: <Receipt size={16} />, href: `${ACADEMY}/payments/orders` },
      { id: "transactions", title: "รายการธุรกรรม", icon: <ArrowLeftRight size={16} />, href: `${ACADEMY}/payments/transactions` },
      { id: "refunds", title: "คำขอคืนเงิน", icon: <Undo2 size={16} />, href: `${ACADEMY}/payments/refunds` },
      { id: "coupons", title: "คูปองส่วนลด", icon: <TicketPercent size={16} />, href: `${ACADEMY}/payments/coupons` },
      { id: "reports", title: "รายงานการเงิน", icon: <BarChart3 size={16} />, href: `${ACADEMY}/payments/reports` },
    ],
  },
];

function leaves(items: MenuItem[]): MenuItem[] {
  return items.flatMap((i) => (i.submenu ? leaves(i.submenu) : [i]));
}

/** เมนูที่ active = href ที่ match ยาวที่สุด */
export function activeMenuHref(pathname: string): string | null {
  const matched = leaves(ACADEMY_MENU)
    .map((i) => i.href!)
    .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
    .sort((a, b) => b.length - a.length);
  return matched[0] ?? null;
}

export function getActiveBigModule(pathname: string): BigModule | null {
  return BIG_MODULES.find((m) => pathname === m.pathPrefix || pathname.startsWith(m.pathPrefix + "/")) ?? null;
}

export function isBackofficeHub(pathname: string): boolean {
  return pathname === "/backoffice" || pathname === "/backoffice/";
}
