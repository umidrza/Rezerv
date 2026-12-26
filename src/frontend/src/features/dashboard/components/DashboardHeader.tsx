import { Compass } from "lucide-react";
import { Link } from "react-router";
import { routes } from "../../../shared/routing/routes";

export default function DashboardHeader({ name = "Guest" }: { name?: string }) {
  return (
    <div className="flex min-h-[88px] items-center justify-between gap-4 rounded-[12px] border border-[#e4e4e7] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex items-center gap-3">
        <img src="/images/login-lobby.png" alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-[#fff7ed]" />
        <div>
          <h1 aria-label="Dashboard" className="text-[22px] font-bold leading-7 tracking-[-0.35px] text-[#18181b]">Welcome back, {name}!</h1>
          <p className="mt-0.5 text-[12px] text-[#71717a]">Manage your stays and discover your next destination.</p>
        </div>
      </div>
      <Link to={routes.hotels} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[8px] bg-[#c84b09] px-4 text-[12px] font-bold text-white hover:bg-[#9f3b07]">
        <Compass size={14} /> Explore Hotels
      </Link>
    </div>
  );
}
