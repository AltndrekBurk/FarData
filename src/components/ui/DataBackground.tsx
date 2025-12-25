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

            {/* Flying Tweets / Message Cards Effect - Enhanced with depth and variation */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {Array.from({ length: 12 }).map((_, i) => {
                    // Random properties for each floating card with more variety
                    const randomTop = Math.random() * 85 + 5; // 5% to 90%
                    const duration = 20 + Math.random() * 25; // 20s to 45s for smoother movement
                    const delay = Math.random() * -30; // Staggered start times
                    const scale = 0.6 + Math.random() * 0.5; // 0.6 to 1.1 size variation
                    const blur = Math.random() > 0.5 ? 'backdrop-blur-sm' : 'backdrop-blur-md';
                    const hasThreeLines = Math.random() > 0.6; // Some cards have 3 lines

                    return (
                        <div
                            key={`tweet-${i}`}
                            className={`absolute left-[-220px] w-52 bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 flex gap-3 ${blur} shadow-2xl shadow-primary/5 animate-float-horizontal hover:bg-white/[0.05] transition-all duration-700`}
                            style={{
                                top: `${randomTop}%`,
                                animationDuration: `${duration}s`,
                                animationDelay: `${delay}s`,
                                transform: `scale(${scale}) rotateY(${Math.random() * 8 - 4}deg)`,
                                opacity: 0.15 + Math.random() * 0.35,
                                height: hasThreeLines ? '5rem' : '4.5rem',
                            }}
                        >
                            {/* Avatar placeholder with gradient */}
                            <div 
                                className="w-9 h-9 rounded-full flex-shrink-0 bg-gradient-to-br from-primary/20 to-secondary/20 border border-white/10"
                                style={{
                                    background: `linear-gradient(135deg, rgba(0,240,255,${0.1 + Math.random() * 0.15}) 0%, rgba(138,43,226,${0.1 + Math.random() * 0.15}) 100%)`
                                }}
                            />
                            {/* Tweet lines placeholders with varied widths */}
                            <div className="flex-1 space-y-2 py-1">
                                <div 
                                    className="h-2 bg-gradient-to-r from-white/15 to-white/5 rounded-full"
                                    style={{ width: `${60 + Math.random() * 30}%` }}
                                />
                                <div className="w-full h-2 bg-gradient-to-r from-white/15 to-white/5 rounded-full" />
                                {hasThreeLines && (
                                    <div 
                                        className="h-2 bg-gradient-to-r from-white/10 to-transparent rounded-full"
                                        style={{ width: `${40 + Math.random() * 40}%` }}
                                    />
                                )}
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
