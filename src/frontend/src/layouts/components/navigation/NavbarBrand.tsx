import BrandLink from "../../../shared/components/layout/BrandLink";

export default function NavbarBrand({ onNavigate }: { onNavigate: () => void }) {
  return (
    <BrandLink
      onNavigate={onNavigate}
      compact
      ariaLabel="Rezerv home"
      className="flex shrink-0 items-center gap-2"
    />
  );
}
