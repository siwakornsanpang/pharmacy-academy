"use client";

import Link from "next/link";
import { BIG_MODULES } from "@/config/menu";
import styles from "./Hub.module.css";

export default function ModuleHubPage() {
  return (
    <div className={styles.hub}>
      <div className={styles.decorBottom} aria-hidden />
      <div className={styles.grid} style={{ gridTemplateColumns: "minmax(0, 260px)", justifyContent: "center" }}>
        {BIG_MODULES.map((mod) => (
          <Link key={mod.id} href={mod.href} className={styles.card}>
            <div className={styles.iconCircle}>{mod.icon}</div>
            <span className={styles.cardTitle}>{mod.title}</span>
            <span className={styles.cardLine} />
          </Link>
        ))}
      </div>
    </div>
  );
}
