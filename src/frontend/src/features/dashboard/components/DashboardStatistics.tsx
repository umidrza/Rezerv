import type { LucideIcon } from "lucide-react";

export interface DashboardStatistic {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: "orange" | "green" | "neutral" | "red";
  hint?: string;
}

export default function DashboardStatistics({ statistics }: { statistics: DashboardStatistic[] }) {
  const toneClasses = {
    orange: "bg-brand-subtle text-brand-primary",
    green: "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-200",
    neutral: "bg-surface-hover text-muted-foreground",
    red: "bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-300",
  } as const;

  const hintClasses = {
    orange: "bg-brand-subtle text-brand-accent-text",
    green: "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200",
    neutral: "bg-surface-hover text-muted-foreground",
    red: "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200",
  } as const;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {statistics.map((stat) => (
        <div key={stat.label} className="min-h-[96px] rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-[8px] ${toneClasses[stat.tone ?? "orange"]}`}>
              <stat.icon size={15} aria-hidden="true" />
            </span>
            {stat.hint && (
              <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${hintClasses[stat.tone ?? "orange"]}`}>
                {stat.hint}
              </span>
            )}
          </div>
          <p className="mt-2 text-[24px] font-bold leading-7 tracking-[-0.4px] text-foreground">{stat.value.toLocaleString()}</p>
          <p className="text-[10px] font-medium text-muted-foreground">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
