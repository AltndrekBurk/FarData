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

            {/* Flying Data Streams (Matrix-lite effect) */}
            <div className="absolute inset-0 overflow-hidden opacity-20 pointer-events-none">
                {Array.from({ length: 20 }).map((_, i) => (
                    <div
                        key={i}
                        className="absolute text-[10px] text-primary font-mono whitespace-nowrap animate-data-stream"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animationDuration: `${10 + Math.random() * 20}s`,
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
