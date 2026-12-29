import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import type { ReactNode } from "react";
import { routes } from "../../../shared/routing/routes";
import BrandLink from "../../../shared/components/layout/BrandLink";

interface AuthPageShellProps {
  title: string;
  description: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  variant?: "split" | "compact";
  marketingBadge?: string;
  marketingTitle?: ReactNode;
  marketingDescription?: ReactNode;
}

export default function AuthPageShell({
  title,
  description,
  children,
  footer,
  variant = "split",
  marketingBadge,
  marketingTitle,
  marketingDescription,
}: AuthPageShellProps) {
  if (variant === "compact") {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background px-4 py-10 sm:py-14">
        <div className="w-full max-w-md rounded-[16px] border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:p-9">
          <div className="mb-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-brand-accent-text">Rezerv account</p>
            <h1 className="text-2xl font-bold tracking-[-0.25px] text-foreground sm:text-3xl">{title}</h1>
            <p className="mt-2 text-muted-foreground">{description}</p>
          </div>
          {children}
          <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-card lg:grid lg:grid-cols-2">
      <section className="relative flex min-h-screen flex-col bg-background px-6 py-8 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between">
          <BrandLink />
          <Link to={routes.home} className="flex items-center gap-1 text-[13px] font-medium tracking-[0.1px] text-muted-foreground">
            <ArrowLeft size={18} />
            Back to Home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[448px] flex-1 flex-col justify-center py-8">
          <div>
            <h1 className="text-[32px] font-bold leading-10 tracking-[-0.4px] text-foreground">{title}</h1>
            <p className="mt-1 max-w-[448px] text-[14px] leading-5 text-muted-foreground">{description}</p>
          </div>
          {children}
          <p className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</p>
        </div>

        <p className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-muted-foreground">
          © 2026 Rezerv Hospitality Inc. Protected by 256-bit TLS encryption.
        </p>
      </section>

      <aside className="relative hidden min-h-screen overflow-hidden bg-[#18181b] lg:block">
        <img src="/images/login-lobby.png" alt="Sunlit boutique hotel lobby lounge" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#18181b]/10" />
        <div className="absolute bottom-12 left-12 right-12 mx-auto max-w-[512px] rounded-[16px] border border-white/20 bg-[#18181b]/80 px-6 py-6">
          <span className="inline-flex rounded-full bg-brand-primary dark:text-brand-primary-foreground px-3 py-1 text-[12px] font-semibold tracking-[0.2px] text-white">{marketingBadge}</span>
          <h2 className="mt-2 text-[24px] font-bold leading-8 tracking-[-0.25px] text-white">{marketingTitle}</h2>
          <p className="mt-2 text-[14px] leading-5 text-white">{marketingDescription}</p>
        </div>
      </aside>
    </div>
  );
}
