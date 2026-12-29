import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Headphones,
  KeyRound,
  Mail,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Link, useNavigate } from "react-router";

import { useAuth } from "../../auth";
import { getMyBookings } from "../../bookings/api/bookingService";
import type { Booking } from "../../bookings/types/booking";
import {
  calculateNights,
  canCancelBooking,
  formatBookingDate,
  toInputDate,
} from "../../bookings/utils/bookingUtils";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";
import { bookingDetailsPath, routes } from "../../../shared/routing/routes";

type HelpCategory =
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

const popularSearches = [
  "Modify dates",
  "Refund status",
  "Check-in code",
  "Invoice receipt",
];

const fieldClassName =
  "field-control h-8 rounded-lg px-2.5 text-[9px] leading-4 focus-visible:outline-2 focus-visible:outline-ring";
const labelClassName = "mb-1 block text-[9px] leading-3 font-medium text-foreground";

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView?.({
    behavior: "smooth",
    block: "start",
  });
}

export default function HelpSupportPage() {
  const { user, isAuthenticated, isCustomer, isAdmin, isHotelManager } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<HelpCategory | "all">(
    "all",
  );
  const [openQuestion, setOpenQuestion] = useState("change-dates");
  const [requestTopic, setRequestTopic] = useState("Reservation Support");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [sendStatus, setSendStatus] = useState("");

  const bookingsQuery = useAsyncData({
    fetchData: getMyBookings,
    fallbackError: "Unable to load your bookings.",
    initialData: [] as Booking[],
    enabled: isCustomer,
  });

  usePageMetadata({
    title: "Help & Support | Rezerv",
    description:
      "Find booking help, answers to common questions, and ways to contact Rezerv support.",
  });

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
  const upcomingBooking = useMemo(() => {
    const today = toInputDate(new Date());
    return bookingsQuery.data
      .filter(
        (booking) =>
          canCancelBooking(booking.status) &&
          booking.checkOut.slice(0, 10) >= today,
      )
      .sort((left, right) => left.checkIn.localeCompare(right.checkIn))[0];
  }, [bookingsQuery.data]);
  const activeBookingId =
    selectedBookingId ?? upcomingBooking?.id ?? "";

  function chooseTopic(topic: HelpTopic) {
    if (topic.id === "account") {
      navigate(isAuthenticated ? routes.accountSettings : routes.login);
      return;
    }

    if (topic.id === "partner") {
      if (isAdmin || isHotelManager) {
        navigate(routes.myHotels);
        return;
      }

      setRequestTopic("Hotel Partnership");
      scrollToSection("support-request");
      return;
    }

    setActiveCategory(topic.id);
    scrollToSection("common-questions");
  }

  function prepareRequest(topic: string, bookingId = "") {
    setRequestTopic(topic);
    if (bookingId) setSelectedBookingId(bookingId);
    scrollToSection("support-request");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const topic = String(values.get("topic") || "General Inquiry");
    const bookingId = String(values.get("bookingId") || "");
    const booking = bookingsQuery.data.find((item) => item.id === bookingId);
    const email = String(values.get("email") || user?.email || "");
    const subject = encodeURIComponent(`[Rezerv Support] ${topic}`);
    const body = encodeURIComponent(
      [
        `Name: ${user?.name || String(values.get("fullName") || "")}`,
        `Email: ${email}`,
        `Topic: ${topic}`,
        booking
          ? `Booking reference: ${booking.id} (${booking.hotelName})`
          : "",
        "",
        String(values.get("message") || ""),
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
      <section className="mx-auto max-w-[1280px] px-4 pb-7 pt-7 sm:px-6 sm:pb-8 sm:pt-8 lg:px-8">
        <div className="max-w-[460px]">
          <div className="inline-flex items-center gap-1 rounded-full bg-brand-subtle px-2.5 py-1 text-[9px] font-semibold text-brand-accent-text">
            <Headphones size={12} aria-hidden="true" />
            24/7 Traveler Support
          </div>
          <h1 className="mt-3 max-w-[400px] text-[30px] font-bold leading-[1.1] tracking-[-0.8px] text-foreground sm:text-[32px]">
            How can we help with your stay?
          </h1>
          <p className="mt-2 max-w-[420px] text-[11px] leading-[16px] text-muted-foreground sm:text-[12px]">
            Search guides, manage an upcoming reservation, or connect with our
            support team.
          </p>

          <div className="relative mt-3 max-w-[404px]">
            <Search
              size={14}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <label htmlFor="support-search" className="sr-only">
              Search help articles, booking details, or policies
            </label>
            <input
              id="support-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setActiveCategory("all");
              }}
              placeholder="Search help articles, booking codes, or policies..."
              className="field-control h-10 w-full rounded-[10px] pl-9 pr-3 text-[10px] leading-4 shadow-sm focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[9px] font-medium text-muted-foreground">
              Popular:
            </span>
            {popularSearches.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setSearch(item);
                  setActiveCategory("all");
                }}
                className="rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:border-brand-primary-dark hover:bg-brand-subtle hover:text-brand-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="bg-background text-foreground">
        <section
          aria-label="Upcoming reservation"
          className="mx-auto max-w-[1280px] px-4 pb-5 pt-7 sm:px-6 lg:px-8"
        >
          <div className="rounded-[14px] border border-border bg-card p-3 text-foreground sm:p-4">
            {!isAuthenticated ? (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[13px] font-semibold">
                    Sign in to view your reservations
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Your booking details are only available to you.
                  </p>
                </div>
                <Link
                  to={routes.login}
                  className="inline-flex h-9 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Sign In
                </Link>
              </div>
            ) : !isCustomer ? (
              <div>
                <p className="text-[13px] font-semibold">
                  Need help with a booking?
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Send the support team a request below and include your
                  reservation reference if you have one.
                </p>
              </div>
            ) : bookingsQuery.loading ? (
              <p role="status" className="text-[12px] text-muted-foreground">
                Loading your upcoming stays...
              </p>
            ) : bookingsQuery.error ? (
              <div>
                <ErrorMessage message={bookingsQuery.error} />
                <Link
                  to={routes.myBookings}
                  className="mt-2 inline-flex text-[11px] font-semibold text-brand-primary hover:underline"
                >
                  Open My Bookings
                </Link>
              </div>
            ) : upcomingBooking ? (
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary">
                    <Building2 size={16} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-200">
                        Upcoming Stay
                      </span>
                      <span className="text-[9px] text-muted-foreground">
                        Ref: {upcomingBooking.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-[12px] font-bold leading-4">
                      {upcomingBooking.hotelName} — {upcomingBooking.roomTypeName}
                    </h3>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[9px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={11} aria-hidden="true" />
                        {formatBookingDate(upcomingBooking.checkIn)} –{" "}
                        {formatBookingDate(upcomingBooking.checkOut)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {calculateNights(
                          upcomingBooking.checkIn,
                          upcomingBooking.checkOut,
                        )}{" "}
                        nights
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 lg:justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      prepareRequest("Reservation Date Change", upcomingBooking.id)
                    }
                    className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-[9px] font-semibold text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Change Dates
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      prepareRequest("Early Check-in Request", upcomingBooking.id)
                    }
                    className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-[9px] font-semibold text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Request Early Check-in
                  </button>
                  <Link
                    to={bookingDetailsPath(upcomingBooking.id)}
                    className="inline-flex h-8 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-2.5 text-[9px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Manage Booking
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[13px] font-semibold">
                    No upcoming stay found
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    You can still browse all your reservations or find a place
                    to stay.
                  </p>
                </div>
                <Link
                  to={routes.hotels}
                  className="inline-flex h-9 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Explore Hotels
                </Link>
              </div>
            )}
          </div>
        </section>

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
              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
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
                    onClick={() => chooseTopic(topic)}
                    className="group flex min-h-[112px] flex-col rounded-[12px] border border-border bg-card p-3 text-left transition duration-150 hover:-translate-y-0.5 hover:border-brand-primary-dark hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary">
                      <Icon size={14} aria-hidden="true" />
                    </span>
                    <span className="mt-2 text-[11px] font-bold leading-4 text-foreground">
                      {topic.title}
                    </span>
                    <span className="mt-0.5 text-[9px] leading-[13px] text-muted-foreground">
                      {topic.description}
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[9px] font-semibold text-brand-primary">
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
            <p className="mt-4 rounded-xl border border-[#3f3f46] bg-[#27272a] px-4 py-5 text-[12px] text-[#d4d4d8]">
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
              <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                {activeCategory === "all"
                  ? "Clear answers for the most frequent traveler requests."
                  : `Guidance for ${helpTopics.find((topic) => topic.id === activeCategory)?.title ?? "this topic"}.`}
              </p>
            </div>
            <Link
              to={routes.faq}
              className="inline-flex items-center gap-1 text-[9px] font-semibold text-brand-accent-text hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Browse all FAQs <ArrowRight size={12} aria-hidden="true" />
            </Link>
            {(activeCategory !== "all" || query) && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all");
                  setSearch("");
                }}
                className="text-[10px] font-semibold text-brand-accent-text hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                        className="flex min-h-[38px] w-full items-center justify-between gap-3 px-2.5 py-2 text-left text-[10px] font-semibold leading-[14px] hover:bg-background focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ring"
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
                      className="border-t border-border px-2.5 py-2 text-[9px] leading-[14px] text-muted-foreground"
                    >
                      {item.answer}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="rounded-xl border border-[#3f3f46] bg-[#27272a] px-4 py-5 text-[12px] text-[#d4d4d8]">
                No answers match your search. Send our team a support request
                and we’ll help you find the right information.
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="contact-support-title"
          className="mx-auto max-w-[1280px] px-4 pb-10 pt-1 sm:px-6 lg:px-8"
        >
          <div className="grid gap-3 lg:grid-cols-[0.78fr_1.12fr]">
            <div>
              <h2
                id="contact-support-title"
                className="text-[17px] font-bold leading-5"
              >
                Reach Us Directly
              </h2>
              <p className="mt-1 text-[9px] leading-[14px] text-muted-foreground">
                Need urgent assistance with an active stay? Our support team is
                available through these channels.
              </p>
              <div className="mt-3 space-y-2">
                <article className="rounded-[11px] border border-border bg-card p-2.5 text-foreground">
                  <div className="flex items-start gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary">
                      <MessageSquare size={13} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[10px] font-semibold leading-[14px]">
                        Send a Support Request
                      </h3>
                      <p className="mt-0.5 text-[9px] leading-[13px] text-muted-foreground">
                        Share your booking reference and details with our team.
                      </p>
                      <a
                        href="#support-request"
                        className="mt-1 inline-flex text-[9px] font-semibold text-brand-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        Open request form
                      </a>
                    </div>
                  </div>
                </article>
                <article className="rounded-[11px] border border-border bg-card p-2.5 text-foreground">
                  <div className="flex items-start gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary">
                      <Phone size={13} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-[10px] font-semibold leading-[14px]">
                        Guest Support Line
                      </h3>
                      <a
                        href="tel:+18005550194"
                        className="mt-0.5 block text-[9px] text-foreground hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        +1 (800) 555-0194
                      </a>
                      <p className="mt-0.5 text-[9px] leading-[13px] text-muted-foreground">
                        Keep your booking reference handy.
                      </p>
                    </div>
                  </div>
                </article>
                <article className="rounded-[11px] border border-border bg-card p-2.5 text-foreground">
                  <div className="flex items-start gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-primary">
                      <Mail size={13} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-[10px] font-semibold leading-[14px]">
                        Email Support
                      </h3>
                      <a
                        href="mailto:support@rezerv.travel"
                        className="mt-0.5 block text-[9px] text-foreground hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        support@rezerv.travel
                      </a>
                      <p className="mt-0.5 text-[9px] leading-[13px] text-muted-foreground">
                        For booking, payment, and account questions.
                      </p>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <section
              id="support-request"
              aria-labelledby="support-request-title"
              className="scroll-mt-20 rounded-[14px] border border-border bg-card p-3 text-foreground sm:p-4"
            >
              <div className="flex items-start gap-2.5">
                <div>
                  <h3
                    id="support-request-title"
                    className="text-[14px] font-bold leading-5"
                  >
                    Submit a Support Request
                  </h3>
                  <p className="mt-0.5 text-[9px] leading-[14px] text-muted-foreground">
                    Your email app will open with the request details so you
                    can review and send them.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-3 space-y-2">
                {!user?.email && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField
                      label="Full Name"
                      htmlFor="support-full-name"
                      labelClassName={labelClassName}
                    >
                      <FormInput
                        id="support-full-name"
                        name="fullName"
                        autoComplete="name"
                        required
                        className={fieldClassName}
                      />
                    </FormField>
                    <FormField
                      label="Email Address"
                      htmlFor="support-email"
                      labelClassName={labelClassName}
                    >
                      <FormInput
                        id="support-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        className={fieldClassName}
                      />
                    </FormField>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    label="Reservation"
                    htmlFor="support-booking"
                    labelClassName={labelClassName}
                  >
                    <select
                      id="support-booking"
                      name="bookingId"
                      value={activeBookingId}
                      onChange={(event) =>
                        setSelectedBookingId(event.target.value)
                      }
                      className={fieldClassName}
                    >
                      <option value="">No booking selected</option>
                      {bookingsQuery.data.map((booking) => (
                        <option key={booking.id} value={booking.id}>
                          {booking.id.slice(0, 8).toUpperCase()} —{" "}
                          {booking.hotelName}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField
                    label="Topic"
                    htmlFor="support-topic"
                    labelClassName={labelClassName}
                  >
                    <select
                      id="support-topic"
                      name="topic"
                      value={requestTopic}
                      onChange={(event) => setRequestTopic(event.target.value)}
                      className={fieldClassName}
                    >
                      <option>Reservation Support</option>
                      <option>Reservation Date Change</option>
                      <option>Early Check-in Request</option>
                      <option>Cancellation or Refund</option>
                      <option>Payment or Receipt</option>
                      <option>Hotel Partnership</option>
                      <option>General Inquiry</option>
                    </select>
                  </FormField>
                </div>

                {user?.email && (
                  <p className="text-[9px] text-muted-foreground">
                    Request details will include your account email:{" "}
                    <span className="font-medium text-muted-foreground">
                      {user.email}
                    </span>
                  </p>
                )}

                <FormField
                  label="Message"
                  htmlFor="support-message"
                  labelClassName={labelClassName}
                >
                  <textarea
                    id="support-message"
                    name="message"
                    rows={3}
                    required
                    placeholder="Tell us a little more about how we can help..."
                    className="field-control min-h-[68px] w-full resize-y rounded-lg px-2.5 py-2 text-[10px] leading-4 focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </FormField>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-[11px] font-semibold text-white transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <MessageSquare size={13} aria-hidden="true" />
                    Send Support Request
                  </button>
                  {sendStatus && (
                    <p role="status" className="text-[10px] text-muted-foreground">
                      <CheckCircle2
                        size={12}
                        className="mr-1 inline text-emerald-700 dark:text-emerald-300"
                        aria-hidden="true"
                      />
                      {sendStatus}
                    </p>
                  )}
                </div>
              </form>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}
