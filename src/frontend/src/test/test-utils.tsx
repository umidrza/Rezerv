/* eslint-disable react-refresh/only-export-components */
import {
    useEffect,
    type ComponentType,
    type PropsWithChildren,
    type ReactElement,
} from "react";
import {
    render,
    type RenderOptions,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "../app/providers/AuthProvider";
import { useAuth } from "../features/auth";
import type { AuthUser } from "../features/auth";

type ProviderProps = PropsWithChildren<{
    user?: AuthUser;
}>;

export type AppRenderOptions = Omit<RenderOptions, "wrapper"> & {
    route?: string;
    user?: AuthUser;
};

function AuthenticatedTestState({ user, children }: ProviderProps) {
    const { login } = useAuth();

    useEffect(() => {
        if (user) {
            login(user);
        }
    }, [login, user]);

    return children;
}

export function createAuthWrapper(
    user?: AuthUser,
    route = "/"
): ComponentType<PropsWithChildren> {
    return function AuthTestWrapper({ children }: PropsWithChildren) {
        return (
            <AuthProvider>
                <MemoryRouter initialEntries={[route]}>
                    <AuthenticatedTestState user={user}>
                        {children}
                    </AuthenticatedTestState>
                </MemoryRouter>
            </AuthProvider>
        );
    };
}

export function renderWithProviders(
    ui: ReactElement,
    options: AppRenderOptions = {}
) {
    const { route = "/", user, ...renderOptions } = options;

    return render(ui, {
        ...renderOptions,
        wrapper: createAuthWrapper(user, route),
    });
}
