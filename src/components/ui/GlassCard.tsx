import { cn } from "~/lib/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    variant?: "default" | "glow" | "dark";
    hoverEffect?: boolean;
}

export function GlassCard({
    children,
    className,
    variant = "default",
    hoverEffect = true,
    ...props
}: GlassCardProps) {
    return (
        <div
            className={cn(
                "relative overflow-hidden rounded-2xl border backdrop-blur-md transition-all duration-300",
                // Base variants
                variant === "default" && "bg-glass-bg border-glass-border",
                variant === "glow" && "bg-glass-bg border-primary/30 shadow-[0_0_15px_rgba(0,240,255,0.1)]",
                variant === "dark" && "bg-black/40 border-glass-border",

                // Hover effects
                hoverEffect && "hover:border-primary/50 hover:shadow-[0_0_20px_rgba(0,240,255,0.15)] hover:-translate-y-1",

                className
            )}
            {...props}
        >
            {/* Noise Texture Overlay */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('/noise.png')]" />

            {/* Content */}
            <div className="relative z-10">
                {children}
            </div>

            {/* Decorative gradient blob for glow variant */}
            {variant === "glow" && (
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/20 blur-3xl rounded-full pointer-events-none" />
            )}
        </div>
    );
}
