import { BadgeCheck, CalendarDays, Headphones, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Benefit {
  icon: LucideIcon;
  title: string;
  description: string;
}

const benefits: Benefit[] = [
  {
    icon: ShieldCheck,
    title: "Best Price Guarantee",
    description: "Directly matched rates with no hidden booking fees.",
  },
  {
    icon: CalendarDays,
    title: "Secure Booking",
    description: "Encrypted payments and instant booking confirmation.",
  },
  {
    icon: BadgeCheck,
    title: "Verified Reviews",
    description: "Every guest comes from verified completed stays.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description: "Multilingual help from local hotel and travel specialists.",
  },
];

export default function BenefitsSection() {
  return (
    <section id="why-rezerv" className="mx-auto max-w-[1280px] px-6 py-10">
      <h2 className="text-[32px] font-bold tracking-[-0.4px] text-foreground">Why Choose Rezerv</h2>
      <p className="mt-1 text-[14px] text-muted-foreground">Built for peace of mind, from search to check-out.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        {benefits.map(({ icon: Icon, title, description }) => (
          <div key={title} className="rounded-[16px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-brand-subtle text-brand-accent-text">
              <Icon size={18} />
            </div>
            <h3 className="mt-4 text-[14px] font-bold text-foreground">{title}</h3>
            <p className="mt-2 text-[12px] leading-5 text-muted-foreground">{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
