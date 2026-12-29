import { Link } from "react-router";

import { routes } from "../../routing/routes";

interface BrandLinkProps {
  onNavigate?: () => void;
  className?: string;
  compact?: boolean;
  ariaLabel?: string;
  to?: string;
}

export default function BrandLink({
  onNavigate,
  className = "flex items-center gap-2",
  compact = false,
  ariaLabel,
  to = routes.home,
}: BrandLinkProps) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className={className}
      aria-label={ariaLabel}
    >
      <img
        src="/images/icon.png"
        alt=""
        className={compact ? "h-8 w-8 object-contain" : "h-9 w-9 object-contain"}
      />
      <span
        className={
          compact
            ? "text-[20px] font-semibold tracking-[-0.5px] text-brand-primary"
            : "text-[20px] font-semibold tracking-[-0.15px] text-brand-primary"
        }
      >
        Rezerv
      </span>
    </Link>
  );
}
