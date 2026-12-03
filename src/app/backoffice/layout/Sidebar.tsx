"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, ChevronRight, LogOut, User } from "lucide-react";
import { ACADEMY_MENU, activeMenuHref, type MenuItem } from "@/config/menu";
import styles from "./Sidebar.module.css";
import { logoutMock } from "@/lib/session";

export default function Sidebar({ isOpen, userName }: { isOpen: boolean; userName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const activeHref = activeMenuHref(pathname);

  const handleLogout = () => {
    logoutMock();
    router.replace("/login");
  };

  return (
    <aside
      className={styles.sidebar}
      style={{
        transform: isOpen ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.3s ease-in-out",
        visibility: isOpen ? "visible" : "hidden",
      }}
    >
      <div className={styles.sidebarContent}>
        {ACADEMY_MENU.map((item) => (
          <SidebarItem key={item.id} item={item} activeHref={activeHref} />
        ))}
      </div>

      <div className={styles.sidebarFooter}>
        <div className={styles.userProfile}>
          <div className={styles.avatar}>
            <User size={22} strokeWidth={2} />
          </div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{userName || "Administrator"}</span>
            <span className={styles.userRole}>ผู้ดูแลระบบ</span>
          </div>
          <button className={styles.logoutBtn} onClick={handleLogout} title="ออกจากระบบ">
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function containsActive(item: MenuItem, activeHref: string | null): boolean {
  if (item.href && item.href === activeHref) return true;
  return Boolean(item.submenu?.some((c) => containsActive(c, activeHref)));
}

function SidebarItem({ item, activeHref, depth = 0 }: { item: MenuItem; activeHref: string | null; depth?: number }) {
  const hasChildren = Boolean(item.submenu?.length);
  const childActive = containsActive(item, activeHref);
  const [open, setOpen] = useState(childActive);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  if (hasChildren) {
    return (
      <div className={`${styles.itemWrapper} ${open ? styles.expandedGroup : ""}`}>
        <button
          type="button"
          className={`${styles.menuItem} ${childActive ? styles.groupActive : ""}`}
          style={{ paddingLeft: depth === 0 ? "12px" : "18px" }}
          title={item.title}
          onClick={() => setOpen((v) => !v)}
        >
          <div className={styles.labelContainer}>
            {item.icon && <span className={styles.icon}>{item.icon}</span>}
            <span className={styles.labelText}>{item.title}</span>
          </div>
          <span className={styles.chevron}>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
        </button>
        {open && (
          <div className={styles.submenuContainer}>
            {item.submenu!.map((child) => (
              <SidebarItem key={child.id} item={child} activeHref={activeHref} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isActive = item.href === activeHref;
  return (
    <div className={styles.itemWrapper}>
      <Link href={item.href || "#"} className={styles.menuLink}>
        <div
          className={`${styles.menuItem} ${isActive ? styles.active : ""} ${depth > 0 ? styles.subItem : ""}`}
          style={{ paddingLeft: depth === 0 ? "12px" : "14px" }}
          title={item.title}
        >
          <div className={styles.labelContainer}>
            {item.icon && <span className={`${styles.icon} ${isActive ? styles.iconActive : ""}`}>{item.icon}</span>}
            <span className={styles.labelText}>{item.title}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}
