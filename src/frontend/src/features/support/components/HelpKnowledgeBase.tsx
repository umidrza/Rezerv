import { useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ChevronDown,
  CreditCard,
  KeyRound,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { routes } from "../../../shared/routing/routes";

export type HelpCategory =
  | "booking"
  | "cancellation"
  | "payment"
  | "check-in"
  | "account"
  | "partner";

interface HelpTopic {
  id: HelpCategory;
  title: string;
  description: string;
  icon: LucideIcon;
  keywords: string;
}

interface HelpQuestion {
  id: string;
  category: HelpCategory;
  question: string;
  answer: string;
  searchTerms: string;
}

function matchesSearch(text: string, value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => text.toLowerCase().includes(term));
}

const helpTopics: HelpTopic[] = [
  {
    id: "booking",
    title: "Bookings & Modifications",
    description: "Change dates, add guests, or switch room categories.",
    icon: CalendarDays,
    keywords: "booking reservation dates modify change confirmation manage stay",
  },
  {
    id: "cancellation",
    title: "Cancellations & Refunds",
    description: "Understand cancellation options and refund status.",
    icon: CreditCard,
    keywords: "cancel cancellation refund policy money cancellation policy",
  },
  {
    id: "payment",
    title: "Payments & Receipts",
    description: "Get help with charges, payment status, or receipts.",
    icon: CreditCard,
    keywords: "payment invoice receipt charge billing issues payment issues",
  },
  {
    id: "check-in",
    title: "Check-in & Property Access",
    description: "Find arrival details and contact your property.",
    icon: KeyRound,
    keywords: "checkin check-in access arrival property room time code",
  },
  {
    id: "account",
    title: "Account & Security",
    description: "Update your profile and keep your account secure.",
    icon: ShieldCheck,
    keywords: "account password security profile sign in",
  },
  {
    id: "partner",
    title: "Hotel Partner Support",
    description: "Get help with a hotel listing or manager account.",
    icon: Building2,
    keywords: "hotel partner manager listing property",
  },
];

const commonQuestions: HelpQuestion[] = [
  {
    id: "change-dates",
    category: "booking",
    question: "How do I modify check-in or check-out dates?",
    answer:
      "Open the reservation from My Bookings to review its details. To request different dates, use the support form below and include your booking reference. Date changes are not applied automatically; the property must confirm availability.",
    searchTerms: "modify dates booking reservation",
  },
  {
    id: "refund",
    category: "cancellation",
    question: "When will my cancellation refund arrive?",
    answer:
      "Refund eligibility depends on the cancellation policy and terms for your reservation. After a refund is approved, the time it takes to appear depends on your payment provider. Contact support with your booking reference if you need help checking its status.",
    searchTerms: "cancellation policy refund",
  },
  {
    id: "receipt",
    category: "payment",
    question: "Where can I download an invoice or receipt?",
    answer:
      "Open your booking details to review the reservation and payment status. If you need a receipt or clarification about a charge, send the support team your booking reference using the form below.",
    searchTerms: "payment issues receipt invoice",
  },
  {
    id: "check-in",
    category: "check-in",
    question: "How do I get a digital check-in code?",
    answer:
      "Check-in instructions depend on the property. Some properties may provide a digital access code, while others use a front desk or another check-in process. Check your booking details or contact the property if instructions are missing.",
    searchTerms: "check-in time early arrival",
  },
];

export default function HelpKnowledgeBase({
  search,
  activeCategory,
  isAuthenticated,
  isAdmin,
  isHotelManager,
  onTopicSelect,
  onClearFilters,
}: {
  search: string;
  activeCategory: HelpCategory | "all";
  isAuthenticated: boolean;
  isAdmin: boolean;
  isHotelManager: boolean;
  onTopicSelect: (category: HelpCategory) => void;
  onClearFilters: () => void;
}) {
  const [openQuestion, setOpenQuestion] = useState("change-dates");
  const query = search.trim().toLowerCase();
  const matchingTopics = useMemo(
    () =>
      helpTopics.filter((topic) =>
        matchesSearch(
          `${topic.title} ${topic.description} ${topic.keywords}`,
          query,
        ),
      ),
    [query],
  );
  const matchingQuestions = useMemo(
    () =>
      commonQuestions.filter((item) => {
        const matchesCategory =
          activeCategory === "all" || item.category === activeCategory;
        const matchesQuery =
          !query ||
          matchesSearch(
            `${item.question} ${item.answer} ${item.category} ${item.searchTerms}`,
            query,
          );
        return matchesCategory && matchesQuery;
      }),
    [activeCategory, query],
  );

  return (
    <>
      <section
        aria-labelledby="help-topics-title"
        className="mx-auto max-w-[1280px] px-4 pb-9 pt-2 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="help-topics-title"
              className="text-[18px] font-bold leading-6 tracking-[-0.2px] sm:text-[20px]"
            >
              Browse by Topic
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Explore guidance for the most common questions.
            </p>
          </div>
        </div>

        {matchingTopics.length > 0 ? (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {matchingTopics.map((topic) => {
              const Icon = topic.icon;
              const guideCount = commonQuestions.filter(
                (item) => item.category === topic.id,
              ).length;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onTopicSelect(topic.id)}
                  className="group flex min-h-[112px] flex-col rounded-[12px] border border-border bg-card p-3 text-left transition duration-150 hover:-translate-y-0.5 hover:border-brand-primary-dark hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary">
                    <Icon size={14} aria-hidden="true" />
                  </span>
                  <span className="mt-2 text-sm font-bold leading-5 text-foreground">
                    {topic.title}
                  </span>
                  <span className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {topic.description}
                  </span>
                  <span className="mt-auto inline-flex min-h-10 items-center gap-1 pt-2 text-xs font-semibold text-brand-primary">
                    {topic.id === "account"
                      ? isAuthenticated
                        ? "Open settings"
                        : "Sign in"
                      : topic.id === "partner"
                        ? isAdmin || isHotelManager
                          ? "Go to Manager Portal"
                          : "Contact support"
                        : `View ${guideCount === 1 ? "guide" : "guides"}`}
                    <ArrowRight
                      size={12}
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-border bg-card px-4 py-5 text-[12px] text-foreground">
            No topics match “{search}”. Try a different search or contact
            support below.
          </p>
        )}
      </section>

      <section
        id="common-questions"
        aria-labelledby="common-questions-title"
        className="mx-auto max-w-[1280px] scroll-mt-20 px-4 pb-10 pt-2 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="common-questions-title"
              className="text-[18px] font-bold leading-6 tracking-[-0.2px] sm:text-[20px]"
            >
              Common Questions & Guides
            </h2>
            <p className="mt-0.5 text-sm leading-6 text-muted-foreground">
              {activeCategory === "all"
                ? "Clear answers for the most frequent traveler requests."
                : `Guidance for ${helpTopics.find((topic) => topic.id === activeCategory)?.title ?? "this topic"}.`}
            </p>
          </div>
          <Link
            to={routes.faq}
            className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Browse all FAQs <ArrowRight size={12} aria-hidden="true" />
          </Link>
          {(activeCategory !== "all" || query) && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex min-h-10 items-center text-xs font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {matchingQuestions.length ? (
            matchingQuestions.map((item) => {
              const isOpen = openQuestion === item.id;
              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-[11px] border border-border bg-card text-foreground"
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`answer-${item.id}`}
                      onClick={() =>
                        setOpenQuestion((current) =>
                          current === item.id ? "" : item.id,
                        )
                      }
                      className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold leading-5 hover:bg-background focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ring"
                    >
                      {item.question}
                      <ChevronDown
                        size={15}
                        aria-hidden="true"
                        className={`shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={`answer-${item.id}`}
                    hidden={!isOpen}
                    className="border-t border-border px-3 py-2 text-sm leading-6 text-muted-foreground"
                  >
                    {item.answer}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="rounded-xl border border-border bg-card px-4 py-5 text-[12px] text-foreground">
              No answers match your search. Send our team a support request
              and we’ll help you find the right information.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
