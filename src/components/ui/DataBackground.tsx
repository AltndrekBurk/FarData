'use client';

export function DataBackground() {
    return (
        <div className="fixed inset-0 z-[-1] overflow-hidden bg-background">
            {/* Deep Space Gradients */}
            <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-secondary/10 blur-[120px] animate-pulse-slow" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[120px] animate-pulse-slow" style={{ animationDelay: '2s' }} />

            {/* Grid Pattern */}
            <div
                className="absolute inset-0 opacity-[0.08]"
                style={{
                    backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.1) 1px, transparent 1px),
                           linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)`,
                    backgroundSize: '40px 40px'
                }}
            />

            {/* Flying Tweets / Message Cards Effect */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none perspective-[1000px]">
                {Array.from({ length: 8 }).map((_, i) => {
                    // Random properties for each floating card
                    const randomTop = Math.random() * 80 + 10; // 10% to 90%
                    const duration = 15 + Math.random() * 20; // 15s to 35s
                    const delay = Math.random() * -20; // Start at different times (negative to pre-warm)
                    const scale = 0.5 + Math.random() * 0.5; // 0.5 to 1.0 size

                    return (
                        <div
                            key={`tweet-${i}`}
                            className="absolute left-[-200px] w-48 h-16 bg-white/5 border border-white/10 rounded-xl p-3 flex gap-3 backdrop-blur-sm shadow-xl animate-float-horizontal"
                            style={{
                                top: `${randomTop}%`,
                                animationDuration: `${10 + Math.random() * 15}s`,
                                animationDelay: `${delay}s`,
                                transform: `scale(${scale})`,
                                opacity: 0.2 + Math.random() * 0.3, // Increased visibility
                            }}
                        >
                            {/* Avatar placeholder */}
                            <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0" />
                            {/* Tweet lines placeholders */}
                            <div className="flex-1 space-y-2 py-1">
                                <div className="w-20 h-2 bg-white/10 rounded" />
                                <div className="w-full h-2 bg-white/10 rounded" />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Flying Data Streams (Matrix-lite effect) - Reduced density for cleanliness */}
            <div className="absolute inset-0 overflow-hidden opacity-10 pointer-events-none">
                {Array.from({ length: 10 }).map((_, i) => (
                    <div
                        key={i}
                        className="absolute text-[10px] text-primary font-mono whitespace-nowrap animate-data-stream"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animationDuration: `${15 + Math.random() * 20}s`,
                            animationDelay: `${Math.random() * 5}s`,
                            transform: `rotate(${Math.random() * 360}deg)`,
                            opacity: Math.random() * 0.5 + 0.2
                        }}
                    >
                        {Math.random() > 0.5 ? '01001010111' : '10110001010'}
                        {Math.random() > 0.5 ? '0xFD3...' : '0x8453...'}
                    </div>
                ))}
            </div>

            {/* Floating Particles (Simulated Data) */}
            <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary rounded-full blur-[1px] animate-float opacity-50" />
            <div className="absolute top-3/4 left-1/3 w-3 h-3 bg-secondary rounded-full blur-[2px] animate-float opacity-30" style={{ animationDelay: '1s', animationDuration: '8s' }} />
            <div className="absolute top-1/3 right-1/4 w-2 h-2 bg-accent rounded-full blur-[1px] animate-float opacity-40" style={{ animationDelay: '3s', animationDuration: '7s' }} />

            {/* Vignette */}
            <div className="absolute inset-0 bg-radial-gradient from-transparent to-background/90" />
        </div>
    );
}
