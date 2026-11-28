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
        <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-slate-900">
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
