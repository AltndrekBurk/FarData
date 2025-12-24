'use client';

import { DataBackground } from "./DataBackground";
import { cn } from "~/lib/utils";

interface PageLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    maxWidth?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

export function PageLayout({
    children,
    className,
    maxWidth = "md",
    ...props
}: PageLayoutProps) {
    return (
        <div className="min-h-screen relative overflow-hidden flex flex-col">
            <DataBackground />

            <main
                className={cn(
                    "flex-1 w-full mx-auto p-4 z-10 animate-in fade-in duration-500",
                    maxWidth === "xs" && "max-w-xs",
                    maxWidth === "sm" && "max-w-sm",
                    maxWidth === "md" && "max-w-md",
                    maxWidth === "lg" && "max-w-lg",
                    maxWidth === "xl" && "max-w-xl",
                    maxWidth === "2xl" && "max-w-2xl",
                    maxWidth === "full" && "max-w-full",
                    className
                )}
                {...props}
            >
                {children}
            </main>
        </div>
    );
}
