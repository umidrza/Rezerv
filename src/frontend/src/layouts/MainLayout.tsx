
import { Outlet } from "react-router";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export default function MainLayout() {
    return (
        <div className="flex min-h-screen flex-col bg-[#fafafa]">
            <a
                href="#main-content"
                className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white focus:translate-y-0"
            >
                Skip to main content
            </a>
            <Navbar />

            <main id="main-content" tabIndex={-1} className="flex-1">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}
