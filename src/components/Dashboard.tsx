'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useDisconnect } from 'wagmi';
import { APP_NAME } from '~/lib/constants';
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
                                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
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
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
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
                            🔬 Participate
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
                            📊 Researcher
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
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">
                                            🔬
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-primary transition-colors">Explore Studies</h3>
                                            <p className="text-gray-400 text-xs">Participate & Earn ETH</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-all">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>

                            <Link href="/my-surveys" className="block">
                                <GlassCard hoverEffect className="p-5 group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-orange-500 flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">
                                            💰
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-accent transition-colors">My Earnings</h3>
                                            <p className="text-gray-400 text-xs">Track your rewards</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-accent group-hover:text-black transition-all">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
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
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary to-purple-600 flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">
                                            📊
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-secondary transition-colors">Research Dashboard</h3>
                                            <p className="text-gray-400 text-xs">Analytics & Management</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-secondary group-hover:text-white transition-all">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>

                            <Link href="/dashboard/create" className="block">
                                <GlassCard hoverEffect className="p-5 group">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">
                                            ✨
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-pink-400 transition-colors">Create Study</h3>
                                            <p className="text-gray-400 text-xs">Launch new research</p>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-pink-500 group-hover:text-white transition-all">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </GlassCard>
                            </Link>
                        </>
                    )}
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-3 pt-4">
                    <GlassCard variant="dark" className="p-3 text-center">
                        <div className="text-xl mb-1">🔒</div>
                        <div className="text-[10px] text-gray-400 font-medium uppercase">Private</div>
                    </GlassCard>
                    <GlassCard variant="dark" className="p-3 text-center">
                        <div className="text-xl mb-1">⚡</div>
                        <div className="text-[10px] text-gray-400 font-medium uppercase">Instant</div>
                    </GlassCard>
                    <GlassCard variant="dark" className="p-3 text-center">
                        <div className="text-xl mb-1">🔐</div>
                        <div className="text-[10px] text-gray-400 font-medium uppercase">Secure</div>
                    </GlassCard>
                </div>
            </div>
        </div>
    );
}
