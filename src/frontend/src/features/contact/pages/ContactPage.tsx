import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Building2,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { Link } from "react-router";

import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";
import { routes } from "../../../shared/routing/routes";

const fieldClassName =
  "field-control h-[26px] rounded-lg px-2.5 text-[10px] leading-4 focus-visible:outline-2 focus-visible:outline-ring";
const labelClassName = "mb-1 block text-[10px] leading-3 font-medium text-foreground";

export default function ContactPage() {
  const [sendStatus, setSendStatus] = useState("");

  usePageMetadata({
    title: "Contact Rezerv Support",
    description:
      "Reach the Rezerv support team for help with stays, bookings, or hotel partnerships.",
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const topic = String(values.get("topic"));
    const bookingReference = String(values.get("bookingReference") || "");
    const subject = encodeURIComponent(`[Rezerv Support] ${topic}`);
    const body = encodeURIComponent(
      [
        `Name: ${String(values.get("fullName"))}`,
        `Email: ${String(values.get("email"))}`,
        `Topic: ${topic}`,
        bookingReference ? `Booking reference: ${bookingReference}` : "",
        "",
        String(values.get("message")),
      ]
        .filter((line) => line !== "")
        .join("\n"),
    );

    setSendStatus(
      "Your email app should open with your message addressed to support@rezerv.travel.",
    );
    window.location.href = `mailto:support@rezerv.travel?subject=${subject}&body=${body}`;
  }

  return (
    <div className="bg-card">
      <section className="mx-auto max-w-[1280px] px-4 pb-8 pt-8 sm:pb-9 sm:pt-9 lg:px-8">
        <div className="inline-flex items-center rounded-full bg-brand-subtle px-2.5 py-1 text-[10px] font-semibold text-brand-accent-text">
          24/7 Hospitality Support
        </div>
        <h1 className="mt-3 text-[32px] font-bold leading-[1.1] tracking-[-0.8px] text-foreground sm:text-[36px]">
          Get in Touch With Rezerv
        </h1>
        <p className="mt-2 max-w-[620px] text-[12px] leading-[18px] text-muted-foreground sm:text-[13px]">
          Need help with an upcoming stay, a refund request, or listing your
          hotel? Reach our team anytime.
        </p>
      </section>

      <section className="bg-background py-8">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-4 px-4 md:grid-cols-[1.42fr_1fr] md:gap-5 lg:px-8">
          <section className="rounded-[16px] border border-border bg-card p-5 shadow-sm">
            <h2 className="text-[16px] font-bold leading-5 text-foreground">
              Send Us a Message
            </h2>
            <p className="text-[10px] leading-4 text-muted-foreground">
              Typical response time is under 2 hours for active bookings.
            </p>

            <form onSubmit={handleSubmit} className="mt-3 space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <FormField
                  label="Full Name"
                  htmlFor="contact-name"
                  labelClassName={labelClassName}
                >
                  <FormInput
                    id="contact-name"
                    name="fullName"
                    autoComplete="name"
                    placeholder="Alex Morgan"
                    required
                    className={fieldClassName}
                  />
                </FormField>
                <FormField
                  label="Email Address"
                  htmlFor="contact-email"
                  labelClassName={labelClassName}
                >
                  <FormInput
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@example.com"
                    required
                    className={fieldClassName}
                  />
                </FormField>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <FormField
                  label="Topic"
                  htmlFor="contact-topic"
                  labelClassName={labelClassName}
                >
                  <select
                    id="contact-topic"
                    name="topic"
                    defaultValue="Reservation Support"
                    className={fieldClassName}
                  >
                    <option>Reservation Support</option>
                    <option>Refund Request</option>
                    <option>Hotel Partnership</option>
                    <option>General Inquiry</option>
                  </select>
                </FormField>
                <FormField
                  label="Booking Reference (Optional)"
                  htmlFor="contact-booking-reference"
                  labelClassName={labelClassName}
                >
                  <FormInput
                    id="contact-booking-reference"
                    name="bookingReference"
                    placeholder="RZ-584920"
                    className={fieldClassName}
                  />
                </FormField>
              </div>

              <FormField
                label="Message"
                htmlFor="contact-message"
                labelClassName={labelClassName}
              >
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  placeholder="Tell us how we can help..."
                  required
                  className="field-control h-[82px] min-h-[82px] resize-y rounded-lg px-2.5 py-2 text-[10px] leading-4 focus-visible:outline-2 focus-visible:outline-ring"
                />
              </FormField>

              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-[11px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Send Message <Send size={13} aria-hidden="true" />
                </button>
                {sendStatus && (
                  <p role="status" className="text-[11px] text-muted-foreground">
                    {sendStatus}
                  </p>
                )}
              </div>
            </form>
          </section>

          <div className="flex flex-col gap-3">
            <section className="rounded-[16px] border border-border bg-card p-4">
              <h2 className="text-[14px] font-semibold leading-5 text-foreground">
                Direct Support Channels
              </h2>
              <ul className="mt-2 space-y-1.5">
                <ContactChannel
                  icon={<Phone size={14} aria-hidden="true" />}
                  title="24/7 Guest Helpline"
                  href="tel:+18005550194"
                  value="+1 (800) 555-0194"
                  detail="Available in English, French, Spanish & German"
                />
                <ContactChannel
                  icon={<Mail size={14} aria-hidden="true" />}
                  title="Guest & Booking Support"
                  href="mailto:support@rezerv.travel"
                  value="support@rezerv.travel"
                />
                <ContactChannel
                  icon={<Building2 size={14} aria-hidden="true" />}
                  title="Hotel Partnerships"
                  href="mailto:partners@rezerv.travel"
                  value="partners@rezerv.travel"
                />
                <ContactChannel
                  icon={<MapPin size={14} aria-hidden="true" />}
                  title="Global Offices"
                  value="15 Neftchilar Ave, Baku · Bahnhofstrasse 42, Zurich"
                />
              </ul>
            </section>

            <section className="rounded-[16px] border border-brand-primary/30 bg-brand-subtle p-4">
              <h2 className="text-[14px] font-semibold leading-5 text-foreground">
                Looking for Quick Answers?
              </h2>
              <p className="mt-1 text-[11px] leading-[17px] text-muted-foreground">
                Check our Frequently Asked Questions for instant help on
                cancellations, check-in times, and refunds.
              </p>
              <Link
                to={routes.faq}
                className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3 text-[10px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Browse FAQ <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}

interface ContactChannelProps {
  icon: ReactNode;
  title: string;
  value: string;
  href?: string;
  detail?: string;
}

function ContactChannel({ icon, title, value, href, detail }: ContactChannelProps) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary-dark">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-[10px] font-semibold leading-[14px] text-foreground">
          {title}
        </h3>
        {href ? (
          <a
            href={href}
            className="block truncate text-[10px] leading-[14px] text-muted-foreground hover:text-brand-accent-text focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            {value}
          </a>
        ) : (
          <p className="text-[10px] leading-[14px] text-muted-foreground">{value}</p>
        )}
        {detail && (
          <p className="text-[9px] leading-[13px] text-muted-foreground">{detail}</p>
        )}
      </div>
    </li>
  );
}
