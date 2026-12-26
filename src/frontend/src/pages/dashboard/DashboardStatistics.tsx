import type { LucideIcon } from "lucide-react";

export interface DashboardStatistic {
  label: string;
  value: number;
  icon: LucideIcon;
}

export default function DashboardStatistics({ statistics }: { statistics: DashboardStatistic[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {statistics.map((stat) => (
        <div key={stat.label} className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">{stat.label}</p>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
              <stat.icon size={19} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{stat.value.toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}
