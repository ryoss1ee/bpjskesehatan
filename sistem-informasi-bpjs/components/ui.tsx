"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

const STAT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  as: Tag = "div",
  role,
  animate = false,
  delay = 0
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
  role?: string;
  animate?: boolean;
  delay?: number;
}) {
  const hasCustomBackground = /(^|\s)bg-/.test(className ?? "");
  const classes = cn(
    "rounded-2xl border border-[#cfe0ef]",
    !hasCustomBackground && "bg-white",
    className
  );

  if (animate) {
    const motionProps = {
      role,
      initial: { opacity: 0, y: 16 },
      whileInView: { opacity: 1, y: 0 },
      viewport: { once: true, margin: "0px 0px -40px 0px" },
      transition: { duration: 0.45, delay, ease: STAT_EASE },
      className: classes
    };

    if (Tag === "section") {
      return <motion.section {...motionProps}>{children}</motion.section>;
    }
    if (Tag === "article") {
      return <motion.article {...motionProps}>{children}</motion.article>;
    }
    return <motion.div {...motionProps}>{children}</motion.div>;
  }

  return (
    <Tag role={role} className={classes}>
      {children}
    </Tag>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2edf7] px-5 py-4 sm:px-6 sm:py-5">
        <div>
          <h2 className="text-base font-semibold text-[#0b2d4d]">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-[#3f5c75]">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div className={cn("p-5 sm:p-6", bodyClassName)}>{children}</div>
    </Card>
  );
}

const badgeStyles: Record<string, string> = {
  teal: "bg-[#e6f0fa] text-[#0b4d80] ring-[#9ec5e4]",
  green: "bg-[#ecfdf5] text-[#0b6b43] ring-[#a7e3c6]",
  amber: "bg-[#fffbeb] text-[#92400e] ring-[#f3d18a]",
  rose: "bg-[#fff5f5] text-[#b83227] ring-[#f2b8b3]",
  slate: "bg-slate-100 text-[#3f5c75] ring-slate-300",
  deep: "bg-[#dfeaf7] text-[#0a2f52] ring-[#b9d4ea]"
};

export function Badge({
  children,
  tone = "teal",
  className
}: {
  children: ReactNode;
  tone?: keyof typeof badgeStyles;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        badgeStyles[tone] ?? badgeStyles.teal,
        className
      )}
    >
      {children}
    </span>
  );
}

export function BiayaBadge({ value }: { value?: string }) {
  return value === "Gratis BPJS" ? (
    <Badge tone="green">Gratis BPJS</Badge>
  ) : (
    <Badge tone="amber">Berbayar Mandiri</Badge>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "teal"
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  accent?: "teal" | "mint" | "amber" | "deep" | "rose";
}) {
  const accents: Record<string, string> = {
    teal: "bg-[#e6f0fa] text-[#0b4d80]",
    mint: "bg-[#ecfdf5] text-[#0b6b43]",
    amber: "bg-[#fffbeb] text-[#92400e]",
    deep: "bg-[#dfeaf7] text-[#0a2f52]",
    rose: "bg-[#fff5f5] text-[#b83227]"
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ duration: 0.45, ease: STAT_EASE }}
      whileHover={{ y: -4 }}
      className="rounded-2xl border border-[#cfe0ef] bg-white p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.04em] text-[#3f5c75]">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[#0b2d4d]">{value}</p>
          {hint ? <p className="mt-2 text-xs text-[#4a6478]">{hint}</p> : null}
        </div>
        <motion.span
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.05, rotate: 5 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", accents[accent])}
        >
          {icon}
        </motion.span>
      </div>
    </motion.div>
  );
}

export function EmptyState({
  title,
  description,
  icon
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#6f93b3] bg-[#f7fafd] px-6 py-10 text-center">
      {icon ? <div className="text-[#0b4d80]" aria-hidden="true">{icon}</div> : null}
      <p className="text-sm font-semibold text-[#0b2d4d]">{title}</p>
      {description ? <p className="max-w-md text-xs text-[#3f5c75]">{description}</p> : null}
    </div>
  );
}

export function Spinner({ label = "Memuat data…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-[#cfe0ef] bg-white px-4 py-3 text-sm text-[#3f5c75]"
    >
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#b7d6ef] border-t-[#1668a8]" />
      {label}
    </div>
  );
}

export function FieldLabel({
  children,
  htmlFor,
  required
}: {
  children: ReactNode;
  htmlFor?: string;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#0b2d4d]">
      {children}
      {required ? <span className="ml-0.5 text-[#b83227]" aria-hidden="true">*</span> : null}
    </label>
  );
}

export const inputClass =
  "min-h-[44px] w-full rounded-lg border border-[#52759a] bg-white px-3.5 py-2.5 text-sm text-[#0b2d4d] transition placeholder:text-[#4a6478] focus:border-[#0b4d80] focus:ring-2 focus:ring-[#0b4d80]/25";

export const buttonPrimary =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1668a8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b4d80] active:bg-[#0a2f52] disabled:opacity-60";

export const buttonGhost =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#5b7fa3] bg-white px-4 py-2.5 text-sm font-semibold text-[#0b2d4d] transition hover:border-[#0b4d80] hover:bg-[#f0f5fb] hover:text-[#0b4d80] active:bg-[#e6f0fa] disabled:opacity-60";

export const buttonDanger =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#e39d97] bg-[#fff5f5] px-3.5 py-2 text-xs font-semibold text-[#b83227] transition hover:bg-[#fde8e6] active:bg-[#fad5d2] disabled:opacity-60";
