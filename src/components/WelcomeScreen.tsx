import { useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Lock, Wallet, Zap, Coins, Microscope } from 'lucide-react';
import { APP_NAME } from '~/lib/constants';
import { GlassCard } from '~/components/ui/GlassCard';
import { DataBackground } from '~/components/ui/DataBackground';

interface WelcomeScreenProps {
    isPending: boolean;
    isInMiniApp: boolean;
}

export function WelcomeScreen({ isPending, isInMiniApp }: WelcomeScreenProps) {
    const { connect } = useConnect();

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
            <DataBackground />

            <div className="w-full max-w-md relative z-10">
                <GlassCard variant="glow" className="p-8">

                    {/* Logo Section */}
                    <div className="flex justify-center mb-8">
                        <div className="relative group">
                            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_30px_rgba(112,0,255,0.4)] group-hover:shadow-[0_0_50px_rgba(0,240,255,0.6)] transition-all duration-500 animate-float">
                                <Microscope className="w-12 h-12 text-white filter drop-shadow-lg" />
                            </div>
                            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-accent rounded-full flex items-center justify-center text-sm shadow-lg animate-pulse-slow">
                                <Coins className="w-4 h-4 text-black" />
                            </div>
                        </div>
                    </div>

                    {/* Hero Text */}
                    <div className="text-center mb-8">
                        <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
                            {APP_NAME}
                        </h1>
                        <p className="text-primary text-xl font-light tracking-wide mb-2 text-glow-primary">
                            Discover • Research • Earn
                        </p>
                        <p className="text-gray-400 text-sm">
                            Privacy-first data collection on Farcaster
                        </p>
                    </div>

                    {/* Feature Grid */}
                    <div className="grid grid-cols-3 gap-3 mb-8">
                        {[
                            { icon: <Lock className="w-6 h-6" />, label: 'Anonymous' },
                            { icon: <Wallet className="w-6 h-6" />, label: 'Earn ETH' },
                            { icon: <Zap className="w-6 h-6" />, label: 'On Base' },
                        ].map((feature, i) => (
                            <GlassCard
                                key={i}
                                variant="dark"
                                className="p-3 text-center flex flex-col items-center justify-center gap-2 group hover:bg-white/5"
                            >
                                <div className="text-primary group-hover:scale-110 transition-transform">{feature.icon}</div>
                                <div className="text-[10px] uppercase tracking-wider text-primary font-bold">{feature.label}</div>
                            </GlassCard>
                        ))}
                    </div>
                    {/* Action Button */}
                    <button
                        onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
                        disabled={isPending}
                        className="w-full py-4 bg-gradient-to-r from-secondary to-primary text-white rounded-xl font-bold text-lg shadow-[0_4px_20px_rgba(112,0,255,0.4)] hover:shadow-[0_4px_30px_rgba(0,240,255,0.6)] transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />

                        {isPending ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Connecting...
                            </>
                        ) : (
                            <>
                                Get Started
                                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </>
                        )}
                    </button>

                    {/* Mini App Hint */}
                    {!isInMiniApp && (
                        <p className="text-center text-gray-500 text-xs mt-6 flex items-center justify-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                            Open in Base App for the full experience
                        </p>
                    )}
                </GlassCard>

                {/* Footer Badges */}
                <div className="flex justify-center gap-4 mt-8 opacity-60">
                    <span className="px-3 py-1 bg-white/5 backdrop-blur-sm rounded-full text-[10px] text-primary border border-white/10 tracking-widest uppercase">
                        Built on Base
                    </span>
                    <span className="px-3 py-1 bg-white/5 backdrop-blur-sm rounded-full text-[10px] text-primary border border-white/10 tracking-widest uppercase">
                        Farcaster Native
                    </span>
                </div>
            </div>
        </div>
    );
}
