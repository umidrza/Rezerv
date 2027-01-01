import { BadgeCheck, HeartHandshake, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface HomeHeroProps {
  searchForm: ReactNode;
}

interface HeroBenefit {
  label: string;
  icon: LucideIcon;
}

const heroBenefits: HeroBenefit[] = [
  { label: "Free cancellation on most stays", icon: ShieldCheck },
  { label: "Instant booking confirmation", icon: BadgeCheck },
  { label: "Best price guarantee", icon: HeartHandshake },
];

export default function HomeHero({ searchForm }: HomeHeroProps) {
  return (
    <section className="relative min-h-[760px] overflow-visible bg-[#18181b] text-white sm:min-h-[700px] lg:h-[520px] lg:min-h-0">
      <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#18181b]/85 via-[#18181b]/55 to-[#18181b]/20" />
      <div className="relative mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 sm:pt-24">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1 text-[12px] font-semibold text-foreground">
          <span className="h-2 w-2 rounded-full bg-brand-primary dark:text-brand-primary-foreground" />
          4,800+ Verified Hotels &amp; Boutique Resorts
        </div>
        <h1 className="mt-4 max-w-2xl text-4xl font-extrabold tracking-[-0.75px] sm:text-5xl">Find Your Perfect Stay</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-6 text-white/95">
          Discover exceptional hotels, compare your options, and book your next stay
          <br className="hidden sm:block" /> with confidence.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {heroBenefits.map(({ label, icon: Icon }) => (
            <span key={label} className="inline-flex items-center gap-1 rounded-full bg-[#18181b]/75 px-3 py-1 text-[13px] font-medium text-white">
              <Icon size={18} aria-hidden="true" /> {label}
            </span>
          ))}
        </div>
      </div>
      <div className="relative z-10 mx-auto mt-8 max-w-[1280px] px-4 pb-6 sm:px-6 lg:absolute lg:bottom-[-68px] lg:left-0 lg:right-0 lg:mt-0 lg:pb-0">
        {searchForm}
      </div>
    </section>
  );
}
