'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useDisconnect } from 'wagmi';
import { Search, Database, Wallet, Plus, LogOut, User, BarChart, Shield, Zap, Lock, ChevronRight, Microscope } from 'lucide-react';
import { GlassCard } from '~/components/ui/GlassCard';
import { DataBackground } from '~/components/ui/DataBackground';

interface DashboardProps {
    pfpUrl?: string;
    displayName?: string;
    fid?: number;
    address?: string;
    isInMiniApp: boolean;
    isConnected: boolean;
}

export function Dashboard({ pfpUrl, displayName, fid, address, isInMiniApp, isConnected }: DashboardProps) {
    const { disconnect } = useDisconnect();
    const [activeTab, setActiveTab] = useState<'participant' | 'researcher'>('participant');

    const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

    return (
        <div className="min-h-screen p-4 pb-20 relative">
            <DataBackground />

            <div className="max-w-md mx-auto space-y-6">
                {/* Profile Card */}
                <GlassCard variant="glow" className="p-6">
                    <div className="flex items-center gap-4">
                        {/* Avatar */}
                        {pfpUrl ? (
                            <img
                                src={pfpUrl}
                                alt="Profile"
                                className="w-16 h-16 rounded-2xl shadow-[0_0_20px_rgba(0,240,255,0.3)] object-cover border-2 border-primary"
                            />
                        ) : (
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg border border-white/10">
                                <User className="w-8 h-8 text-white" />
                            </div>
                        )}

                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-bold text-white truncate">
                                {displayName ? `Hi, ${displayName}` : 'Welcome Back'}
                            </h2>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                                {isInMiniApp && fid && (
                                    <span className="inline-flex items-center gap-1 text-[10px] text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
                                        <span className="w-1 h-1 rounded-full bg-primary animate-pulse"></span>
                                        FID: {fid}
                                    </span>
                                )}
                                {address && (
                                    <span className="text-[10px] text-gray-400 font-mono bg-white/5 px-2 py-0.5 rounded-full border border-white/5">
                                        {formatAddress(address)}
                                    </span>
                                )}
                            </div>
                        </div>

                        {isConnected && (
                            <button
                                onClick={() => disconnect()}
                                className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                                title="Disconnect"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </GlassCard>

                {/* Tab Switcher */}
                <div className="flex p-1 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
                    <button
                        onClick={() => setActiveTab('participant')}
                        className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all relative overflow-hidden ${activeTab === 'participant'
                            ? 'text-white shadow-lg'
                            : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        {activeTab === 'participant' && (
                            <div className="absolute inset-0 bg-gradient-to-r from-secondary to-primary opacity-80" />
                        )}
                        <span className="relative z-10 flex items-center justify-center gap-2">
                            <Zap className="w-4 h-4" /> Explore Quests
                        </span>
                    </button>
                    <button
                        onClick={() => setActiveTab('researcher')}
                        className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all relative overflow-hidden ${activeTab === 'researcher'
                            ? 'text-white shadow-lg'
                            : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        {activeTab === 'researcher' && (
                            <div className="absolute inset-0 bg-gradient-to-r from-secondary to-primary opacity-80" />
                        )}
                        <span className="relative z-10 flex items-center justify-center gap-2">
                            <Microscope className="w-4 h-4" /> Survey Architect
                        </span>
                    </button>
                </div>

                {/* Action Grid */}
                <div className="grid gap-4 animate-in slide-in-from-bottom-5 fade-in duration-500">
                    {activeTab === 'participant' ? (
                        <>
                            <Link href="/surveys" className="block">
                                <GlassCard hoverEffect className="p-5 group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                                            <Zap className="w-6 h-6 border-2 border-white/20 rounded-full p-1" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-primary transition-colors">Start Quests</h3>
                                            <p className="text-gray-400 text-xs">Help researchers & Earn Rewards</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-all">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>

                            <Link href="/my-surveys" className="block">
                                <GlassCard hoverEffect className="p-5 group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-orange-500 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                                            <Wallet className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-accent transition-colors">My Rewards</h3>
                                            <p className="text-gray-400 text-xs">Track your earned ETH</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-accent group-hover:text-black transition-all">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link href="/dashboard" className="block">
                                <GlassCard hoverEffect className="p-5 group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary to-purple-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                                            <BarChart className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-secondary transition-colors">Survey Dashboard</h3>
                                            <p className="text-gray-400 text-xs">Manage your research assets</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-secondary group-hover:text-white transition-all">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>

                            <Link href="/dashboard/create" className="block">
                                <GlassCard hoverEffect className="p-5 group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                                            <Plus className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-pink-400 transition-colors">New Survey</h3>
                                            <p className="text-gray-400 text-xs">Deploy the source of truth</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-pink-500 group-hover:text-white transition-all">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>
                        </>
                    )}
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-3 pt-4">
                    <GlassCard variant="dark" className="p-3 text-center flex flex-col items-center justify-center">
                        <Lock className="w-6 h-6 mb-1 text-gray-400" />
                        <div className="text-[10px] text-gray-400 font-medium uppercase tracking-tight">Onchain Proof Data</div>
                    </GlassCard>
                    <GlassCard variant="dark" className="p-3 text-center flex flex-col items-center justify-center">
                        <Zap className="w-6 h-6 mb-1 text-gray-400" />
                        <div className="text-[10px] text-gray-400 font-medium uppercase tracking-tight">Instant Reach</div>
                    </GlassCard>
                    <GlassCard variant="dark" className="p-3 text-center flex flex-col items-center justify-center">
                        <Shield className="w-6 h-6 mb-1 text-gray-400" />
                        <div className="text-[10px] text-gray-400 font-medium uppercase tracking-tight">Target Audience</div>
                    </GlassCard>
                </div>
            </div>
        </div>
    );
}
