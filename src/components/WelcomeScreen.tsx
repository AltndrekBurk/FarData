import { useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Lock, Wallet, Zap, Coins, Microscope, Users, CheckCircle, Shield } from 'lucide-react';
import { APP_NAME } from '~/lib/constants';
import { GlassCard } from '~/components/ui/GlassCard';
import { DataBackground } from '~/components/ui/DataBackground';

interface WelcomeScreenProps {
    isPending: boolean;
    isInMiniApp: boolean;
    onAccept?: () => void;
}

export function WelcomeScreen({ isPending, isInMiniApp, onAccept }: WelcomeScreenProps) {
    const { connect } = useConnect();

    // Mini app içindeyken direkt devam et, cüzdan bağlamaya gerek yok
    // docs/llms-full.txt: "Defer authentication: Let users explore and reach first value before prompting"
    const handleGetStarted = () => {
        if (isInMiniApp && onAccept) {
            // Mini app'te FID zaten var, cüzdan sadece ödeme zamanı istenir
            onAccept();
        } else {
            // Web'de normal cüzdan bağlantısı
            connect({ connector: coinbaseWallet({ appName: 'FarData' }) });
        }
    };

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

                    {/* Mini App Privacy Notice */}
                    {isInMiniApp && (
                        <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-xl">
                            <div className="flex items-start gap-3">
                                <Shield className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="text-xs text-gray-300 mb-2">
                                        <span className="font-semibold text-white">Gizlilik Garantisi:</span> Kimliğiniz yalnızca uygunluk kontrolü için kullanılır ve yanıtlarınızla <span className="text-accent">asla ilişkilendirilmez.</span>
                                    </p>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        <span className="inline-flex items-center gap-1 text-[10px] text-green-400 bg-green-500/10 px-2 py-1 rounded-full">
                                            <CheckCircle className="w-3 h-3" /> Anonim Cevaplar
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-[10px] text-primary bg-primary/10 px-2 py-1 rounded-full">
                                            <CheckCircle className="w-3 h-3" /> Kimlik Korumalı
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Button */}
                    <button
                        onClick={handleGetStarted}
                        disabled={isPending}
                        className="w-full py-4 bg-gradient-to-r from-secondary to-primary text-white rounded-xl font-bold text-lg shadow-[0_4px_20px_rgba(112,0,255,0.4)] hover:shadow-[0_4px_30px_rgba(0,240,255,0.6)] transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 relative overflow-hidden group mb-8"
                    >
                        <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />

                        {isPending ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Bağlanıyor...
                            </>
                        ) : (
                            <>
                                {isInMiniApp ? 'Kabul Et ve Devam Et' : 'Başla'}
                                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </>
                        )}
                    </button>

                    {/* Mini App Auth Info */}
                    {isInMiniApp && (
                        <p className="text-center text-gray-500 text-[10px] mb-4">
                            Devam ederek gizlilik politikasını kabul etmiş olursunuz.
                            <br />Cüzdan bağlantısı sadece ödül almak istediğinizde istenecektir.
                        </p>
                    )}

                    {/* Value Propositions */}
                    <div className="space-y-6">
                        <h3 className="text-center text-sm font-semibold text-gray-500 uppercase tracking-widest mb-6 border-b border-white/10 pb-2">
                            Why FarData?
                        </h3>

                        <div className="grid gap-4">
                            {/* Onchain Proof Data */}
                            <div className="flex gap-4 items-start group">
                                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 group-hover:bg-accent/20 transition-colors">
                                    <Microscope className="w-5 h-5 text-accent" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1">Onchain Proof Data</h4>
                                    <p className="text-xs text-gray-400 leading-relaxed">
                                        Real human responses backed by cryptographic proof on Base.
                                    </p>
                                </div>
                            </div>

                            {/* Suitable Target Audience */}
                            <div className="flex gap-4 items-start group">
                                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                                    <Users className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1">Suitable Target Audience</h4>
                                    <p className="text-xs text-gray-400 leading-relaxed">
                                        Reach verified users based on on-chain activity and social graph.
                                    </p>
                                </div>
                            </div>

                            {/* Reach User Instantly */}
                            <div className="flex gap-4 items-start group">
                                <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-secondary/20 transition-colors">
                                    <Zap className="w-5 h-5 text-secondary" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1">Reach Users Instantly</h4>
                                    <p className="text-xs text-gray-400 leading-relaxed">
                                        Collect high-velocity data from engaged communities immediately.
                                    </p>
                                </div>
                            </div>

                            {/* Incentive Program */}
                            <div className="flex gap-4 items-start group">
                                <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-orange-500/20 transition-colors">
                                    <Coins className="w-5 h-5 text-orange-500" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1">Incentive Program</h4>
                                    <p className="text-xs text-gray-400 leading-relaxed">
                                        Automated ETH rewards for quality participation.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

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
