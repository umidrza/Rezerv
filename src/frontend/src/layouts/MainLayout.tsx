
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { useAuth } from "../features/auth";
import { routes } from "../shared/routing/routes";
import { authenticatedNavigationLinks } from "./navigation";

export default function MainLayout() {
    const location = useLocation();
    const { isAuthenticated, isAdmin, isHotelManager } = useAuth();
    const isManagerPortal = isAdmin || isHotelManager;
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const isSimplePublicPage =
        location.pathname === routes.about ||
        location.pathname === routes.contact ||
        location.pathname === routes.support ||
        location.pathname === routes.faq ||
        location.pathname === routes.legal;

    const isSidebarPage =
        isAuthenticated &&
        authenticatedNavigationLinks.some(
            (link) =>
                "to" in link &&
                link.placements.includes("sidebar") &&
                (location.pathname === link.to ||
                    (link.to === routes.reservations &&
                        isManagerPortal &&
                        (/^\/hotels\/[^/]+\/bookings$/.test(location.pathname) ||
                            /^\/bookings\/[^/]+$/.test(location.pathname))) ||
                    (link.to === routes.roomTypes &&
                        location.pathname.startsWith(`${routes.roomTypes}/`))),
        );

    useEffect(() => {
        if (!location.hash) return;

        const frame = window.requestAnimationFrame(() => {
            document
                .getElementById(location.hash.slice(1))
                ?.scrollIntoView({ block: "start" });
        });

        return () => window.cancelAnimationFrame(frame);
    }, [location.hash, location.pathname]);

    return (
        <div className="flex min-h-screen flex-col bg-[#fafafa]">
            <a
                href="#main-content"
                className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white focus:translate-y-0"
            >
                Skip to main content
            </a>
            <Header
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)}
            />

            <main id="main-content" tabIndex={-1} className={`flex-1 transition-[margin] duration-200 ${isSidebarPage ? sidebarCollapsed ? "lg:ml-[72px]" : "lg:ml-60" : ""}`}>
                <Outlet />
            </main>
            {!isSidebarPage && (
                <Footer
                    className={isSimplePublicPage ? "!mt-0" : ""}
                />
            )}
        </div>
    );
}
