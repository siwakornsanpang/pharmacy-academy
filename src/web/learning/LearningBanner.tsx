"use client";

import Link from "next/link";
import { ChevronLeft } from 'lucide-react';
import styles from "./LearningBanner.module.css";

interface LearningBannerProps {
    title?: string;
    subtitle?: string;
    image?: string;
    /** ปุ่ม "กลับ" มุมซ้ายบน (แบบหน้า งานประชุม / ข่าวสาร ของ pharmacy-web) */
    backHref?: string;
    backLabel?: string;
}

export default function LearningBanner({
    title = "Pharmacy Academy",
    subtitle = "ยกระดับทักษะและวิชาชีพเภสัชกรรม ด้วยคอร์สเรียนออนไลน์ที่หลากหลายและทันสมัย",
    image,
    backHref,
    backLabel = "กลับสู่หน้าหลัก",
}: LearningBannerProps) {
    return (
        <div
            className={styles.banner}
            style={image ? { backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url('${image}')` } : undefined}
        >
            <div className={styles.bannerOverlay}>
                {backHref && (
                    <Link href={backHref} className={styles.backBtn}>
                        <ChevronLeft size={20} />
                        <span>{backLabel}</span>
                    </Link>
                )}
                <div className={styles.bannerContent}>
                    <h1 className={`${styles.bannerTitle} ThaiFont`}>{title}</h1>
                    <p className={`${styles.bannerSubtitle} ThaiFont`}>{subtitle}</p>
                </div>
            </div>
        </div>
    );
}
