import {
  BadgeCheck,
  Handshake,
  WalletCards,
} from "lucide-react";
import { Link } from "react-router";

import { routes } from "../../../shared/routing/routes";
import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";

const statistics = [
  { value: "4,800+", label: "Verified Hotels & Resorts" },
  { value: "42", label: "Countries Worldwide" },
  { value: "98.4%", label: "Guest Satisfaction" },
  { value: "$0", label: "Hidden Booking Fees" },
];

const principles = [
  {
    icon: BadgeCheck,
    title: "Curated Quality",
    description:
      "Every hotel meets strict standards for cleanliness, accurate photography, and attentive service.",
  },
  {
    icon: WalletCards,
    title: "Transparent Pricing",
    description:
      "Taxes, breakfast options, and cancellation terms are shown upfront before you enter your card.",
  },
  {
    icon: Handshake,
    title: "Direct Partnerships",
    description:
      "We work directly with hoteliers so your reservation is confirmed straight into their front desk.",
  },
];

export default function AboutPage() {
  usePageMetadata({
    title: "About Rezerv | Hospitality Built on Trust & Clarity",
    description:
      "Learn how Rezerv connects travelers with verified hotels through transparent pricing and direct partnerships.",
  });

  return (
    <div className="bg-card">
      <section className="mx-auto grid max-w-[1280px] items-center gap-6 px-4 py-7 sm:px-6 md:grid-cols-2 lg:px-8">
        <div>
          <span className="inline-flex rounded-full bg-brand-subtle px-2.5 py-1 text-[10px] font-semibold text-brand-accent-text">
            About Rezerv
          </span>
          <h1 className="mt-3 max-w-[390px] text-[30px] font-bold leading-[1.12] tracking-[-0.65px] text-foreground sm:text-[32px]">
            Hospitality Built on Trust &amp; Clarity
          </h1>
          <p className="mt-2 text-[11px] leading-[16px] text-muted-foreground">
            We started Rezerv with a simple belief: booking an extraordinary
            hotel should feel as calm and welcoming as arriving at the front
            desk.
          </p>
          <p className="mt-2 text-[10px] leading-[15px] text-muted-foreground">
            By partnering directly with independent boutique hotels and leading
            resorts, we remove hidden fees, verify every property in person or
            through guest audits, and give hoteliers modern tools to welcome
            travelers.
          </p>
        </div>
        <img
          src="/images/hotel-exterior.png"
          alt="A seaside resort with a pool at sunset"
          className="aspect-[3/2] w-full rounded-[10px] object-cover shadow-sm"
        />
      </section>

      <section className="bg-background py-7 text-white sm:py-8">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {statistics.map((statistic) => (
              <div
                key={statistic.label}
                className="rounded-[10px] border border-border bg-card px-3 py-3 text-foreground sm:px-4"
              >
                <p className="text-[20px] font-bold leading-6 tracking-[-0.3px]">
                  {statistic.value}
                </p>
                <p className="mt-0.5 text-[9px] leading-3 text-muted-foreground">
                  {statistic.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7">
            <h2 className="text-[18px] font-bold leading-5 tracking-[-0.2px]">
              What Guides Every Stay
            </h2>
            <p className="mt-0.5 text-[9px] leading-3 text-muted-foreground">
              Three principles behind every property on Rezerv.
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {principles.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="rounded-[10px] border border-border bg-card p-3 text-foreground shadow-sm"
                >
                  <span className="flex size-6 items-center justify-center rounded-md bg-brand-subtle text-brand-accent-text">
                    <Icon size={13} aria-hidden="true" />
                  </span>
                  <h3 className="mt-1.5 text-[11px] font-semibold leading-4">
                    {title}
                  </h3>
                  <p className="mt-0.5 text-[9px] leading-[13px] text-muted-foreground">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <section className="mt-7 flex flex-col gap-3 rounded-[10px] border border-border bg-brand-subtle px-4 py-3 text-foreground sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[14px] font-semibold leading-5">
                Ready to Plan Your Next Escape?
              </h2>
              <p className="mt-0.5 text-[9px] leading-3 text-muted-foreground">
                Explore verified stays worldwide or connect with our team to
                list your property on Rezerv.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link
                to={routes.hotels}
                className="inline-flex h-8 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3 text-[10px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Explore Hotels
              </Link>
              <Link
                to={routes.contact}
                className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-3 text-[10px] font-semibold text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Contact Us
              </Link>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
