import type { LucideIcon } from "lucide-react";

export interface DashboardStatistic {
  label: string;
  value: number;
  icon: LucideIcon;
}

export default function DashboardStatistics({ statistics }: { statistics: DashboardStatistic[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {statistics.map((stat) => (
        <div key={stat.label} className="min-h-[116px] rounded-[12px] border border-[#e4e4e7] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-[#52525b]">{stat.label}</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#fff7ed] text-[#783200]">
              <stat.icon size={15} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-[28px] font-bold leading-8 tracking-[-0.4px] text-[#18181b]">{stat.value.toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}
