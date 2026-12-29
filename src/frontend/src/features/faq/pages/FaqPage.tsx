import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Link } from "react-router";

import FormInput from "../../../shared/components/FormInput";
import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";
import { routes } from "../../../shared/routing/routes";

const topics = [
  "All Topics",
  "Booking & Stay",
  "Payments & Refunds",
  "Cancellations",
  "Hotel Partners",
] as const;

type Topic = (typeof topics)[number];

const questions: {
  id: string;
  question: string;
  answer: string;
  topic: Exclude<Topic, "All Topics">;
}[] = [
  {
    id: "booking-confirmation",
    topic: "Booking & Stay",
    question: "How do I receive my booking confirmation?",
    answer:
      "Your booking confirmation and reference code (e.g. RZ-584920) are emailed immediately after checkout and are always accessible in your Customer Dashboard under My Bookings.",
  },
  {
    id: "cancellation-policy",
    topic: "Cancellations",
    question: "What is Rezerv's free cancellation policy?",
    answer:
      "Cancellation terms depend on the rate you selected. Check the cancellation details in your booking before requesting a cancellation; eligible bookings can be managed from My Bookings.",
  },
  {
    id: "refund-timing",
    topic: "Payments & Refunds",
    question: "How long do refunds take to appear on my card?",
    answer:
      "After a refund is processed, the time it takes to appear depends on your card issuer or bank. If it has not appeared after their usual processing period, contact support with your booking reference.",
  },
  {
    id: "early-checkin",
    topic: "Booking & Stay",
    question: "Can I request early check-in or late check-out?",
    answer:
      "Early check-in and late check-out depend on the hotel's availability. Contact the property before arrival to ask about options and any additional charges.",
  },
  {
    id: "taxes-breakfast",
    topic: "Payments & Refunds",
    question: "Are taxes and breakfast included in the listed price?",
    answer:
      "Inclusions vary by room and rate. Review the price breakdown, breakfast details, taxes, and cancellation terms shown for your selected room before checkout.",
  },
  {
    id: "list-hotel",
    topic: "Hotel Partners",
    question: "How can I list my hotel on Rezerv?",
    answer:
      "Contact our team using the Hotel Partnership topic on the Contact page and we’ll help you with the next steps.",
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<Topic>("All Topics");
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(
    questions[0].id,
  );

  usePageMetadata({
    title: "Frequently Asked Questions | Rezerv",
    description:
      "Find answers about Rezerv bookings, stays, payments, cancellations, and hotel partnerships.",
  });

  const visibleQuestions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    return questions.filter((item) => {
      const matchesTopic =
        selectedTopic === "All Topics" || item.topic === selectedTopic;
      const matchesQuery =
        !normalizedQuery ||
        `${item.question} ${item.answer}`
          .toLocaleLowerCase()
          .includes(normalizedQuery);

      return matchesTopic && matchesQuery;
    });
  }, [query, selectedTopic]);

  return (
    <div className="bg-card">
      <section className="bg-card px-4 py-6">
        <div className="mx-auto max-w-[510px]">
          <span className="inline-flex rounded-full bg-brand-subtle px-2.5 py-1 text-[10px] font-semibold text-brand-accent-text">
            Help Center
          </span>
          <h1 className="mt-2 text-[30px] font-bold leading-[1.12] tracking-[-0.65px] text-foreground sm:text-[32px]">
            Frequently Asked Questions
          </h1>
          <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
            Quick answers about bookings, payments, cancellations, and hotel
            partnerships.
          </p>
          <label className="relative mt-2 block max-w-[345px]">
            <span className="sr-only">Search frequently asked questions</span>
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <FormInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search questions (e.g. refund, check-in, breakfast)..."
              className="field-control h-7 rounded-full bg-background pl-8 pr-3 text-[10px] focus-visible:outline-2 focus-visible:outline-ring"
            />
          </label>
        </div>
      </section>

      <section className="min-h-[448px] bg-background px-4 py-7 sm:py-8">
        <div className="mx-auto max-w-[510px]">
          <div
            className="mb-3 flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter questions by topic"
          >
            {topics.map((topic) => {
              const isSelected = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedTopic(topic)}
                  className={`rounded-full border px-2 py-1 text-[9px] font-medium leading-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    isSelected
                      ? "border-brand-primary-dark bg-brand-subtle text-brand-accent-text"
                      : "border-input bg-transparent text-muted-foreground hover:border-white"
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            {visibleQuestions.map((item) => {
              const isOpen = openQuestionId === item.id;
              const answerId = `${item.id}-answer`;

              return (
                <article
                  key={item.id}
                  className="rounded-[10px] border border-border bg-card px-2.5 py-2.5 text-foreground"
                >
                  <h2>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() =>
                        setOpenQuestionId(isOpen ? null : item.id)
                      }
                      className="flex w-full items-center justify-between gap-3 text-left text-[11px] font-semibold leading-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {item.question}
                      <ChevronDown
                        size={13}
                        aria-hidden="true"
                        className={`shrink-0 text-muted-foreground transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </h2>
                  {isOpen && (
                    <p
                      id={answerId}
                      className="mt-2 text-[9px] leading-[13px] text-muted-foreground"
                    >
                      {item.answer}
                    </p>
                  )}
                </article>
              );
            })}
            {visibleQuestions.length === 0 && (
              <p
                role="status"
                className="rounded-[10px] border border-border bg-card px-3 py-4 text-[11px] text-muted-foreground"
              >
                No questions match your search. Try another topic or keyword.
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-2 rounded-[10px] border border-border bg-brand-subtle px-3.5 py-3 text-foreground sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[12px] font-semibold leading-4">
                Still have questions?
              </h2>
              <p className="mt-0.5 text-[9px] leading-3 text-muted-foreground">
                Our 24/7 guest support team is ready to help.
              </p>
            </div>
            <Link
              to={routes.contact}
              className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3 text-[9px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
