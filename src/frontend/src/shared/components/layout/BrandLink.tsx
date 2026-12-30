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
  className = "flex items-center gap-0",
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
        className={
          compact ? "h-12 w-12 object-contain" : "h-13 w-13 object-contain"
        }
      />
      <span
        className={`-ml-2 text-[20px] font-semibold ${
          compact ? "tracking-[-0.5px]" : "tracking-[-0.15px]"
        } text-brand-primary`}
      >
        Rezerv
      </span>
    </Link>
  );
}
