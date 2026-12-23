import type { ReactNode } from "react";

interface AuthLayoutProps {
    title: string;
    description: string;
    children: ReactNode;
    footer: ReactNode;
}

export default function AuthLayout({
    title,
    description,
    children,
    footer,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#fafafa] px-4 py-10 sm:py-14">
            <div className="w-full max-w-md rounded-[16px] border border-[#e4e4e7] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:p-9">
                <div className="mb-8">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#783200]">Rezerv account</p>
                    <h1 className="text-2xl font-bold tracking-[-0.25px] text-[#18181b] sm:text-3xl">
                        {title}
                    </h1>
                    <p className="mt-2 text-slate-500">{description}</p>
                </div>

                {children}

                <p className="mt-6 text-center text-sm text-slate-500">
                    {footer}
                </p>
            </div>
        </div>
    );
}
