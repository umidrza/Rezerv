import BrandLink from "../../../shared/components/layout/BrandLink";
import { brandNavigationLink } from "../../navigation";

export default function NavbarBrand({ onNavigate }: { onNavigate: () => void }) {
  return (
    <BrandLink
      onNavigate={onNavigate}
      to={brandNavigationLink.to}
      compact
      ariaLabel={brandNavigationLink.label}
      className="flex shrink-0 items-center gap-2"
    />
  );
}
