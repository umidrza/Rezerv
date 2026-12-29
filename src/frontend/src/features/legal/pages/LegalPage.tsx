import { useState } from "react";
import { Link } from "react-router";

import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";
import { routes } from "../../../shared/routing/routes";

type LegalTab = "privacy" | "terms" | "cookies";

const tabs: { id: LegalTab; label: string }[] = [
  { id: "privacy", label: "Privacy Policy" },
  { id: "terms", label: "Terms of Service" },
  { id: "cookies", label: "Cookie Preferences" },
];

const tabSections: Record<
  LegalTab,
  { id: string; title: string; paragraphs: string[] }[]
> = {
  privacy: [
    {
      id: "data-we-collect",
      title: "1. Information We Collect",
      paragraphs: [
        "To create and manage an account or reservation, Rezerv processes information such as your name, email address, optional phone number, stay dates, room selection, guest count, and any stay preferences or requests you provide.",
        "Reservation information is shared with the selected hotel as needed to manage your booking and stay.",
      ],
    },
    {
      id: "payment-security",
      title: "2. Payment Security & Your Rights",
      paragraphs: [
        "Payments are processed through Stripe Checkout. Rezerv stores payment references and status, but does not store raw card security codes.",
        "You can update your profile details in My Profile, deactivate your account in Account Settings (deactivation retains your account and booking data), or contact support@rezerv.travel with a personal data request.",
      ],
    },
  ],
  terms: [
    {
      id: "booking-cancellations",
      title: "3. Booking & Cancellations",
      paragraphs: [
        "Your reservation is subject to the rate and property terms shown before checkout. Review those details, including cancellation terms and room inclusions, before confirming your booking.",
        "Customers can cancel bookings in Submitted or Approved status from My Bookings. Other booking statuses may not be eligible for customer cancellation.",
      ],
    },
    {
      id: "stay-and-refunds",
      title: "Your Stay and Refunds",
      paragraphs: [
        "Check-in and check-out dates, guest count, room capacity, and property rules apply to each reservation. Contact the hotel directly about stay requests such as early check-in or late check-out.",
        "When a refund is issued, the time it takes to appear depends on your bank or card issuer. Contact Rezerv Support if you need help with a refund.",
      ],
    },
  ],
  cookies: [
    {
      id: "cookie-controls",
      title: "4. Cookie Controls",
      paragraphs: [
        "Rezerv uses a necessary, HTTP-only authentication cookie to keep signed-in sessions working. Temporary booking progress and your selected language are stored in browser session or local storage.",
        "Optional advertising and analytics cookies are not currently enabled. You can clear site cookies and browser storage in your browser settings; doing so may sign you out or reset saved preferences.",
      ],
    },
  ],
};

const quickLinks: {
  label: string;
  tab: LegalTab;
  sectionId: string;
}[] = [
  { label: "1. Data We Collect", tab: "privacy", sectionId: "data-we-collect" },
  {
    label: "2. Payment Security",
    tab: "privacy",
    sectionId: "payment-security",
  },
  {
    label: "3. Booking & Cancellations",
    tab: "terms",
    sectionId: "booking-cancellations",
  },
  { label: "4. Cookie Controls", tab: "cookies", sectionId: "cookie-controls" },
];

export default function LegalPage() {
  const [activeTab, setActiveTab] = useState<LegalTab>("privacy");

  usePageMetadata({
    title: "Privacy Policy & Terms | Rezerv",
    description:
      "Review how Rezerv handles booking information, payments, reservations, and browser storage.",
  });

  const navigateToSection = (tab: LegalTab, sectionId: string) => {
    setActiveTab(tab);
    window.requestAnimationFrame(() => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView?.({ block: "start" });
    });
  };

  const moveTabFocus = (tab: LegalTab) => {
    setActiveTab(tab);
    document.getElementById(`legal-tab-${tab}`)?.focus();
  };

  return (
    <div className="bg-card">
      <section className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1280px]">
          <span className="inline-flex rounded-full bg-brand-subtle px-2.5 py-1 text-[10px] font-semibold text-brand-accent-text">
            Legal &amp; Trust
          </span>
          <h1 className="mt-3 text-[34px] font-bold leading-[1.12] tracking-[-0.7px] text-foreground sm:text-[36px]">
            Privacy Policy &amp; Terms
          </h1>
          <p className="mt-2 text-[12px] leading-5 text-muted-foreground sm:text-[13px]">
            How Rezerv protects your personal data, secures payments, and
            governs hotel reservations.
          </p>
          <p className="mt-1.5 text-[9px] font-semibold leading-4 text-muted-foreground">
            Last updated: January 15, 2026
          </p>
        </div>
      </section>

      <section className="bg-background px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
        <div className="mx-auto max-w-[1280px]">
          <div
            role="tablist"
            aria-label="Legal documents"
            className="flex flex-wrap gap-1.5 border-b border-border pb-2"
          >
            {tabs.map((tab, index) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`legal-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`legal-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowRight") {
                      moveTabFocus(tabs[(index + 1) % tabs.length].id);
                    } else if (event.key === "ArrowLeft") {
                      moveTabFocus(
                        tabs[(index - 1 + tabs.length) % tabs.length].id,
                      );
                    }
                  }}
                  className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold leading-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    isSelected
                      ? "border-brand-primary-dark bg-brand-subtle text-brand-accent-text"
                      : "border-border bg-transparent text-muted-foreground hover:bg-card/10"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(190px,0.31fr)_minmax(0,1fr)] lg:gap-6">
            <aside className="h-fit rounded-[12px] border border-border bg-card p-3 text-foreground">
              <h2 className="text-[9px] font-semibold uppercase leading-4 text-muted-foreground">
                Quick Links
              </h2>
              <nav className="mt-1.5 flex flex-col gap-1" aria-label="Legal topics">
                {quickLinks.map((quickLink) => (
                  <button
                    key={quickLink.sectionId}
                    type="button"
                      onClick={() =>
                        navigateToSection(quickLink.tab, quickLink.sectionId)
                      }
                    className="text-left text-[10px] leading-4 text-foreground transition-colors hover:text-brand-accent-text focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {quickLink.label}
                  </button>
                ))}
              </nav>
              <div className="mt-2.5 border-t border-border pt-2">
                <Link
                  to={routes.contact}
                  className="text-[9px] font-semibold leading-4 text-brand-accent-text hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                >
                  Questions? Contact Legal
                </Link>
              </div>
            </aside>

            <div
              id={`legal-panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`legal-tab-${activeTab}`}
              tabIndex={0}
              className="space-y-2.5 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {tabSections[activeTab].map((section) => (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-20 rounded-[12px] border border-border bg-card p-4 text-foreground sm:p-4"
                >
                  <h2 className="text-[14px] font-semibold leading-5">
                    {section.title}
                  </h2>
                  {section.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="mt-1.5 text-[10px] leading-[15px] text-muted-foreground sm:text-[11px]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
