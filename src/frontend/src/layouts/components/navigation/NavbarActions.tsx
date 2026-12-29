import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { authActionLinks } from "../../navigation";
import { Button } from "../../../shared/components/ui/button";

const publicActionLinks = [
  { ...authActionLinks.login, variant: "outline" },
  { ...authActionLinks.register, variant: "brand" },
] as const;

interface NavbarActionsProps {
  isLoading: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
}

export default function NavbarActions({
  isLoading,
  mobile = false,
  onNavigate,
}: NavbarActionsProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <span
        className={
          mobile
            ? "py-3 text-sm text-muted-foreground"
            : "text-sm text-muted-foreground"
        }
      >
        {t(mobile ? "nav.checkingSession" : "nav.loading")}
      </span>
    );
  }

  return (
    <>
      {publicActionLinks.map(({ label, to, translationKey, variant }) => (
        <Button
          key={to}
          asChild
          variant={variant}
          size="lg"
          className={
            mobile
              ? "h-10 w-full rounded-[10px] px-4"
              : "h-9 rounded-[10px] px-4"
          }
        >
          <Link to={to} onClick={mobile ? onNavigate : undefined}>
            {t(translationKey, { defaultValue: label })}
          </Link>
        </Button>
      ))}
    </>
  );
}
