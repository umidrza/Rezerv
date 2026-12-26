import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./hooks/useAuth";
import LoadingState from "../../shared/components/LoadingState";
import { routes } from "../../shared/routing/routes";

type Role = "Admin" | "HotelManager" | "Customer";

interface ProtectedRouteProps {
  allowedRoles?: Role[];
}

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    isAdmin,
    isHotelManager,
    isCustomer,
  } = useAuth();

  const location = useLocation();

  if (isLoading) {
    return <LoadingState message="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={routes.login}
        state={{ from: location }}
        replace
      />
    );
  }

  if (allowedRoles) {
    const hasRequiredRole = allowedRoles.some((role) => {
      if (role === "Admin") return isAdmin;
      if (role === "HotelManager") return isHotelManager;
      if (role === "Customer") return isCustomer;

      return false;
    });

    if (!hasRequiredRole) {
      return <Navigate to={routes.home} replace />;
    }
  }

  return <Outlet />;
}