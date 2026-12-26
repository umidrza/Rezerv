import { Link } from "react-router";

import { routes } from "../../constants/routes";

interface BrandLinkProps {
  onNavigate?: () => void;
  className?: string;
  compact?: boolean;
  ariaLabel?: string;
}

export default function BrandLink({
  onNavigate,
  className = "flex items-center gap-2",
  compact = false,
  ariaLabel,
}: BrandLinkProps) {
  return (
    <Link
      to={routes.home}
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
            ? "text-[20px] font-semibold tracking-[-0.5px] text-[#f97316]"
            : "text-[20px] font-semibold tracking-[-0.15px] text-[#f97316]"
        }
      >
        Rezerv
      </span>
    </Link>
  );
}
