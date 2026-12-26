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
    orange: "bg-[#fff7ed] text-[#c84b09]",
    green: "bg-[#eefbf2] text-[#15803d]",
    neutral: "bg-[#f4f4f5] text-[#52525b]",
    red: "bg-[#fef2f2] text-[#dc2626]",
  } as const;

  const hintClasses = {
    orange: "bg-[#fff7ed] text-[#783200]",
    green: "bg-[#eefbf2] text-[#166534]",
    neutral: "bg-[#f4f4f5] text-[#52525b]",
    red: "bg-[#fef2f2] text-[#b91c1c]",
  } as const;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {statistics.map((stat) => (
        <div key={stat.label} className="min-h-[96px] rounded-[12px] border border-[#e4e4e7] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md">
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
          <p className="mt-2 text-[24px] font-bold leading-7 tracking-[-0.4px] text-[#18181b]">{stat.value.toLocaleString()}</p>
          <p className="text-[10px] font-medium text-[#52525b]">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
