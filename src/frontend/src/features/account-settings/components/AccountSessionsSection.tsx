import { Clock3, Laptop, Monitor, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AccountSession } from "../types/accountSettings";

export default function AccountSessionsSection({
  sessions,
  disabled,
  locale,
  onRevoke,
}: {
  sessions: AccountSession[];
  disabled: boolean;
  locale: string;
  onRevoke: (session: AccountSession) => void;
}) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="active-sessions-title">
      <div className="mb-3 flex items-start gap-2">
        <Laptop size={16} className="mt-0.5 text-brand-primary" aria-hidden="true" />
        <div>
          <h3 id="active-sessions-title" className="text-[12px] font-bold text-foreground">
            {t("settings.sessions")}
          </h3>
          <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
            {t("settings.sessionsDescription")}
          </p>
        </div>
      </div>
      {sessions.length === 0 ? (
        <p className="py-2 text-[11px] text-muted-foreground">
          {t("settings.noSessions")}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-primary">
                {session.userAgent.toLowerCase().includes("mobile") ? (
                  <Smartphone size={16} aria-hidden="true" />
                ) : (
                  <Monitor size={16} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-foreground">
                  {describeDevice(session.userAgent)}
                  {session.isCurrent && (
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-200">
                      {t("settings.currentSession")}
                    </span>
                  )}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Clock3 size={12} aria-hidden="true" />
                  {t("settings.sessionCreated")}:{" "}
                  {formatDate(session.createdAt, locale)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRevoke(session)}
                disabled={disabled}
                aria-label={
                  session.isCurrent
                    ? t("settings.revokeSession")
                    : `${t("settings.revoke")} ${describeDevice(session.userAgent)}`
                }
                className="rounded-lg border border-border px-3 py-2 text-[10px] font-semibold text-muted-foreground hover:border-red-200 dark:hover:border-red-800 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-700 dark:hover:text-red-200 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t("settings.revoke")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function describeDevice(userAgent: string): string {
  const browser = userAgent.includes("Edg")
    ? "Edge"
    : userAgent.includes("Firefox")
      ? "Firefox"
      : userAgent.includes("Chrome")
        ? "Chrome"
        : userAgent.includes("Safari")
          ? "Safari"
          : "Browser";
  const platform = userAgent.includes("Windows")
    ? "Windows"
    : userAgent.includes("Android")
      ? "Android"
      : userAgent.includes("iPhone") || userAgent.includes("iPad")
        ? "iOS"
        : userAgent.includes("Mac")
          ? "macOS"
          : userAgent.includes("Linux")
            ? "Linux"
            : "";
  return [browser, platform].filter(Boolean).join(" on ") || "Unknown device";
}

function formatDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
