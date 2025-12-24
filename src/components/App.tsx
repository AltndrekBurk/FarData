'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { APP_NAME } from '~/lib/constants';
import { useMiniAppContext } from './MiniAppReady';

/**
 * Main App component with FarData themed welcome screen.
 * 
 * Per docs/llms-full.txt:
 * - "Use client context: Prefill known fields (handle, pfp, address) from the client"
 * - "Social-native UX: Apps run inside Base App with identity, smart wallet, and sharing built-in"
 * 
 * Shows user profile when in Mini App context or wallet connected.
 */
export default function App() {
  const { address, isConnected } = useAccount();
  const { connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const [activeTab, setActiveTab] = useState<'participant' | 'researcher'>('participant');
  
  // Get Mini App context (user info from Base App)
  const { context, isInMiniApp, isReady } = useMiniAppContext();
  
  // User info from Mini App context
  const miniAppUser = context?.user;
  const displayName = miniAppUser?.displayName || miniAppUser?.username;
  const pfpUrl = miniAppUser?.pfpUrl;
  const fid = miniAppUser?.fid;

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // Determine if user is "connected" (either via wallet or Mini App context)
  const hasAccess = isConnected || (isInMiniApp && fid);

  // Loading state while checking Mini App context
  if (!isReady && !isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
      </div>
    );
  }

  // Not connected and not in Mini App - Show welcome screen
  if (!hasAccess) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center p-4 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
        </div>

        <div className="w-full max-w-md relative z-10">
          {/* Glass Card */}
          <div className="glass-card overflow-hidden glow">
            {/* Header with animated gradient */}
            <div className="h-2 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 shimmer" />
            
            {/* Content */}
            <div className="px-8 py-10">
              {/* Logo/Icon */}
              <div className="flex justify-center mb-8">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center shadow-2xl pulse-glow">
                    <span className="text-4xl">🔬</span>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center text-xs">
                    💰
                  </div>
                </div>
              </div>
              
              {/* Welcome text */}
              <h1 className="text-3xl font-bold text-center text-white mb-3">
                {APP_NAME}
              </h1>
              <p className="text-center text-purple-200 text-lg mb-2">
                Discover • Research • Earn
              </p>
              <p className="text-center text-gray-400 mb-8 text-sm">
                Privacy-first data collection on Farcaster
              </p>
              
              {/* Features */}
              <div className="grid grid-cols-3 gap-3 mb-8">
                <div className="text-center p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-all">
                  <div className="text-2xl mb-2">🔒</div>
                  <div className="text-xs text-purple-200 font-medium">Anonymous</div>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-all">
                  <div className="text-2xl mb-2">💎</div>
                  <div className="text-xs text-purple-200 font-medium">Earn ETH</div>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-all">
                  <div className="text-2xl mb-2">⚡</div>
                  <div className="text-xs text-purple-200 font-medium">On Base</div>
                </div>
              </div>
              
              {/* Connect Button */}
              <button
                onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
                disabled={isPending}
                className="w-full py-4 bg-gradient-to-r from-purple-600 via-violet-600 to-purple-600 text-white rounded-2xl font-semibold text-lg shadow-lg hover:shadow-purple-500/30 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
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
              
              {/* Mini App hint */}
              {!isInMiniApp && (
                <p className="text-center text-gray-500 text-xs mt-4 flex items-center justify-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  Open in Base App for the best experience
                </p>
              )}
            </div>
          </div>
          
          {/* Footer badges */}
          <div className="flex justify-center gap-4 mt-6">
            <span className="px-3 py-1 bg-white/5 backdrop-blur-sm rounded-full text-xs text-purple-300 border border-white/10">
              Built on Base
            </span>
            <span className="px-3 py-1 bg-white/5 backdrop-blur-sm rounded-full text-xs text-purple-300 border border-white/10">
              Farcaster Native
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Connected (via wallet or Mini App) - Show profile dashboard
  return (
    <div className="min-h-screen gradient-bg p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Profile Card */}
        <div className="glass-card overflow-hidden mb-6 glow">
          {/* Header gradient */}
          <div className="h-2 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500" />
          
          {/* Profile content */}
          <div className="p-6">
            <div className="flex items-center gap-4 mb-6">
              {/* Avatar */}
              {pfpUrl ? (
                <img 
                  src={pfpUrl} 
                  alt="Profile" 
                  className="w-16 h-16 rounded-2xl shadow-lg object-cover border-2 border-purple-400/50"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center shadow-lg">
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              )}
              
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white">
                  {displayName ? `Welcome, ${displayName}!` : 'Welcome back!'}
                </h2>
                <p className="text-purple-200">Ready to discover with {APP_NAME}?</p>
                <div className="flex items-center gap-2 mt-1">
                  {isInMiniApp && fid && (
                    <span className="inline-flex items-center gap-1 text-xs text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                      FID: {fid}
                    </span>
                  )}
                  {address && (
                    <span className="text-xs text-gray-400 font-mono bg-white/5 px-2 py-0.5 rounded-full">
                      {formatAddress(address)}
                    </span>
                  )}
                </div>
              </div>
              
              {isConnected && (
                <button
                  onClick={() => disconnect()}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-red-400 transition-colors hover:bg-red-400/10 rounded-lg"
                >
                  Disconnect
                </button>
              )}
            </div>
            
            {/* Role Tabs */}
            <div className="flex gap-2 mb-6 p-1 bg-white/5 rounded-xl border border-white/10">
              <button
                onClick={() => setActiveTab('participant')}
                className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'participant'
                    ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                🔬 Participate
              </button>
              <button
                onClick={() => setActiveTab('researcher')}
                className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'researcher'
                    ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                📊 Researcher
              </button>
            </div>
            
            {/* Tab Content */}
            {activeTab === 'participant' ? (
              <div className="grid gap-4">
                <Link
                  href="/surveys"
                  className="p-5 bg-white/5 rounded-2xl border border-white/10 hover:border-purple-400/50 hover:bg-white/10 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-2xl shadow-lg">
                      🔬
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white group-hover:text-purple-300 transition-colors">
                        Explore Studies
                      </h3>
                      <p className="text-gray-400 text-sm">
                        Participate in research & earn ETH
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
                
                <Link
                  href="/my-surveys"
                  className="p-5 bg-white/5 rounded-2xl border border-white/10 hover:border-purple-400/50 hover:bg-white/10 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-2xl shadow-lg">
                      💰
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white group-hover:text-purple-300 transition-colors">
                        My Earnings
                      </h3>
                      <p className="text-gray-400 text-sm">
                        View completed studies & track rewards
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4">
                <Link
                  href="/dashboard"
                  className="p-5 bg-white/5 rounded-2xl border border-white/10 hover:border-purple-400/50 hover:bg-white/10 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-2xl shadow-lg">
                      📊
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white group-hover:text-purple-300 transition-colors">
                        Research Dashboard
                      </h3>
                      <p className="text-gray-400 text-sm">
                        Manage studies & view analytics
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
                
                <Link
                  href="/dashboard/create"
                  className="p-5 bg-white/5 rounded-2xl border border-white/10 hover:border-purple-400/50 hover:bg-white/10 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-2xl shadow-lg">
                      ✨
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white group-hover:text-purple-300 transition-colors">
                        Create Study
                      </h3>
                      <p className="text-gray-400 text-sm">
                        Launch a new incentivized research
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
        
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center hover:scale-105 transition-transform">
            <div className="text-3xl mb-1">🔒</div>
            <div className="text-purple-200 text-sm font-medium">Anonymous</div>
          </div>
          <div className="glass-card p-4 text-center hover:scale-105 transition-transform">
            <div className="text-3xl mb-1">⚡</div>
            <div className="text-purple-200 text-sm font-medium">Instant Pay</div>
          </div>
          <div className="glass-card p-4 text-center hover:scale-105 transition-transform">
            <div className="text-3xl mb-1">🔐</div>
            <div className="text-purple-200 text-sm font-medium">Privacy First</div>
          </div>
        </div>
      </div>
    </div>
  );
}
