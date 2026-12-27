import { createContext } from "react";
import type { AuthUser } from "./types/auth";

interface AuthContextType {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    isAdmin: boolean;
    isHotelManager: boolean;
    isCustomer: boolean;
    login: (user: AuthUser) => void;
    updateName: (name: string) => void;
    clearSession: () => void;
    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);