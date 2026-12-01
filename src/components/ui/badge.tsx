import * as React from "react";
import { cn } from "@/lib/serialize";

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "primary" | "accent" | "success" | "warning" | "danger" | "orange";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
    primary: "bg-blue-600/15 text-blue-600 dark:text-blue-400 border border-blue-500/20",
    accent: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20",
    success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
    warning: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20",
    danger: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20",
    orange: "bg-orange-500 text-white",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
