import { BadgeCheck, CalendarDays, Headphones, ShieldCheck } from "lucide-react";

export default function BenefitsSection() {
  const benefits = [
    [ShieldCheck, "Best Price Guarantee", "Directly matched rates with no hidden booking fees."],
    [CalendarDays, "Secure Booking", "Encrypted payments and instant booking confirmation."],
    [BadgeCheck, "Verified Reviews", "Every guest comes from verified completed stays."],
    [Headphones, "24/7 Support", "Multilingual help from local hotel and travel specialists."],
  ];

  return (
    <section id="why-rezerv" className="mx-auto max-w-[1280px] px-6 py-10">
      <h2 className="text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">Why Choose Rezerv</h2>
      <p className="mt-1 text-[14px] text-[#52525b]">Built for peace of mind, from search to check-out.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        {benefits.map(([Icon, title, text]) => (
          <div key={title as string} className="rounded-[16px] border border-[#e4e4e7] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#fff7ed] text-[#783200]">
              <Icon size={18} />
            </div>
            <h3 className="mt-4 text-[14px] font-bold text-[#18181b]">{title as string}</h3>
            <p className="mt-2 text-[12px] leading-5 text-[#52525b]">{text as string}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
