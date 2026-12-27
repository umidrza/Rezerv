import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { ApiError } from "../../shared/api/client";
import {
  AuthContext,
  getCurrentUser,
  getUserRoles,
  logoutUser,
  type AuthUser,
} from "../../features/auth";
import { getAccountSettings } from "../../features/account-settings/api/accountSettingsService";
import i18n from "../../shared/i18n";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const sessionGeneration = useRef(0);

  const roles = getUserRoles(user);
  const isAuthenticated = Boolean(user);
  const isAdmin = roles.includes("Admin");
  const isHotelManager = roles.includes("HotelManager");
  const isCustomer = roles.includes("Customer");

  const login = useCallback((authenticatedUser: AuthUser) => {
    sessionGeneration.current += 1;
    setUser(authenticatedUser);
    setIsLoading(false);
  }, []);

  const updateName = useCallback((name: string) => {
    setUser((currentUser) =>
      currentUser ? { ...currentUser, name } : currentUser,
    );
  }, []);

  const clearSession = useCallback(() => {
    sessionGeneration.current += 1;
    setUser(null);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    const generation = ++sessionGeneration.current;
    await logoutUser();
    if (generation === sessionGeneration.current) {
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const generation = sessionGeneration.current;

    async function hydrateUser() {
      try {
        const currentUser = await getCurrentUser();
        if (isMounted && generation === sessionGeneration.current) {
          setUser(currentUser);
        }
      } catch (error) {
        if (
          isMounted &&
          generation === sessionGeneration.current &&
          !(error instanceof ApiError && error.status === 401)
        ) {
          console.error("Failed to restore the current session.", error);
        }
      } finally {
        if (isMounted && generation === sessionGeneration.current) {
          setIsLoading(false);
        }
      }
    }

    void hydrateUser();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      sessionGeneration.current += 1;
      setUser(null);
      setIsLoading(false);
    }

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    let isCurrent = true;
    const generation = sessionGeneration.current;
    const languageAtRequest = i18n.language;
    void getAccountSettings()
      .then((settings) => {
        if (
          isCurrent &&
          generation === sessionGeneration.current &&
          i18n.language === languageAtRequest
        ) {
          return i18n.changeLanguage(settings.language);
        }
        return undefined;
      })
      .catch((error: unknown) => {
        if (isCurrent && generation === sessionGeneration.current) {
          console.error("Failed to load the account language preference.", error);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        isAdmin,
        isHotelManager,
        isCustomer,
        login,
        updateName,
        clearSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
