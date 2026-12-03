"use client";

import Link from "next/link";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import s from "./ui.module.css";

export { s };

export function PageHeader({
  title,
  subtitle,
  crumbs = [],
  actions,
}: {
  title: string;
  subtitle?: string;
  crumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
}) {
  return (
    <div className={s.header}>
      <div>
        <div className={s.breadcrumb}>
          <Link href="/backoffice/module/academy/dashboard">Pharmacy Academy</Link>
          {crumbs.map((c, i) => (
            <span key={i}>
              {" / "}
              {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
            </span>
          ))}
        </div>
        <h1 className={s.title}>{title}</h1>
        {subtitle && <p className={s.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  );
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={`${s.container} ${wide ? s.wide : ""}`}>{children}</div>;
}

export function StatCard({ icon, label, value, hint, trend }: { icon: ReactNode; label: string; value: ReactNode; hint?: ReactNode; trend?: number }) {
  return (
    <div className={s.statCard}>
      <div className={s.statIcon}>{icon}</div>
      <div>
        <div className={s.statLabel}>{label}</div>
        <div className={s.statValue}>{value}</div>
        {(hint || trend !== undefined) && (
          <div className={s.statHint}>
            {trend !== undefined && (
              <span className={trend >= 0 ? s.up : s.down}>
                {trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%{" "}
              </span>
            )}
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className={s.statsGrid}>{children}</div>;
}

type Tone = "success" | "warning" | "danger" | "info" | "muted" | "brand";
const toneClass: Record<Tone, string> = {
  success: s.success,
  warning: s.warning,
  danger: s.dangerBadge,
  info: s.info,
  muted: s.mutedBadge,
  brand: s.brand,
};
export function Badge({ tone = "muted", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`${s.badge} ${toneClass[tone]}`}>{children}</span>;
}

export function Card({ title, sub, actions, children, icon }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; icon?: ReactNode }) {
  return (
    <section className={s.card}>
      {(title || actions) && (
        <div className={s.cardHead}>
          <div>
            {title && (
              <h3 className={s.cardTitle}>
                {icon}
                {title}
              </h3>
            )}
            {sub && <p className={s.cardSub}>{sub}</p>}
          </div>
          {actions && <div className={s.actions}>{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={s.tabs}>
      {tabs.map((t) => (
        <button key={t.id} type="button" className={`${s.tab} ${t.id === value ? s.tabActive : ""}`} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Segment<T extends string>({ options, value, onChange }: { options: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={s.segment}>
      {options.map((o) => (
        <button key={o.id} type="button" className={o.id === value ? s.segOn : ""} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={s.overlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`${s.modal} ${wide ? s.modalWide : ""}`}>
        <div className={s.modalHead}>
          <h3>{title}</h3>
          <button className={s.iconBtn} onClick={onClose} type="button" aria-label="ปิด">
            <X size={18} />
          </button>
        </div>
        <div className={s.modalBody}>{children}</div>
        {footer && <div className={s.modalFoot}>{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className={s.field}>
      <span>
        {label} {hint && <small>{hint}</small>}
      </span>
      {children}
    </label>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className={s.progress} title={`${value}%`}>
      <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Cover({ color, label, size = "sm" }: { color: string; label: string; size?: "sm" | "lg" }) {
  return (
    <div className={`${s.cover} ${size === "sm" ? s.coverSm : s.coverLg}`} style={{ background: `linear-gradient(135deg, ${color}, #3f462c)` }}>
      {size === "sm" ? label.slice(0, 6) : label}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className={`${s.empty} ${s.center}`} style={{ padding: "2rem" }}>{children}</div>;
}

export function BarChart({ data, format }: { data: { label: string; amount: number }[]; format?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.amount), 1);
  return (
    <div className={s.bars}>
      {data.map((d) => (
        <div key={d.label} className={s.barCol}>
          <span className={s.barValue}>{format ? format(d.amount) : d.amount}</span>
          <div className={s.bar} style={{ height: `${(d.amount / max) * 80}%` }} />
          <span className={s.barLabel}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}
