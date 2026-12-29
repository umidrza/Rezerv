
import type { ReactNode } from "react";

interface BookingSectionProps {
  title: string;
  children: ReactNode;
}

export default function BookingSection({
  title,
  children,
}: BookingSectionProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-foreground">
        {title}
      </h2>

      <div className="mt-5">
        {children}
      </div>
    </section>
  );
}
