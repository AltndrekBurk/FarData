'use client';

import { useState, useEffect } from 'react';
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
  const [activeTab, setActiveTab] = useState<'participant' | 'company'>('participant');
  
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
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="bg-amber-50 rounded-3xl shadow-2xl overflow-hidden border-4 border-amber-100">
            {/* Header decoration */}
            <div className="h-16 bg-gradient-to-r from-amber-200 via-amber-100 to-amber-200 relative">
              <div className="absolute inset-0 opacity-30">
                {[...Array(12)].map((_, i) => (
                  <div 
                    key={i}
                    className="absolute w-full h-px bg-amber-400"
                    style={{ top: `${(i + 1) * 8}%` }}
                  />
                ))}
              </div>
            </div>
            
            {/* Content */}
            <div className="px-8 pb-8 pt-4 relative">
              {/* Icon */}
              <div className="flex justify-center mb-6">
                <div className="w-24 h-24 rounded-full bg-white border-4 border-indigo-100 flex items-center justify-center shadow-lg">
                  <svg 
                    className="w-12 h-12 text-indigo-600" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" 
                    />
                  </svg>
                </div>
              </div>
              
              {/* Welcome text */}
              <h1 className="text-3xl font-bold text-center text-gray-900 mb-2 font-serif italic">
                Welcome to {APP_NAME}!
              </h1>
              
              <p className="text-center text-gray-600 mb-8 leading-relaxed">
                Your privacy-first survey journey starts here.
                <br />
                <span className="text-indigo-600 font-medium">Earn rewards</span> for your honest opinions.
              </p>
              
              {/* Features */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="text-center">
                  <div className="text-2xl mb-1">🔒</div>
                  <div className="text-xs text-gray-600">Anonymous</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl mb-1">💰</div>
                  <div className="text-xs text-gray-600">Earn ETH</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl mb-1">⚡</div>
                  <div className="text-xs text-gray-600">On Base</div>
                </div>
              </div>
              
              {/* Connect Button */}
              <button
                onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData Survey' }) })}
                disabled={isPending}
                className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isPending ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    Get Started
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </>
                )}
              </button>
              
              {/* Mini App hint */}
              {!isInMiniApp && (
                <p className="text-center text-gray-500 text-xs mt-4">
                  Open in Base App for the best experience
                </p>
              )}
              
              {/* Pagination dots (decorative) */}
              <div className="flex justify-center gap-2 mt-6">
                <div className="w-2 h-2 rounded-full bg-indigo-600" />
                <div className="w-2 h-2 rounded-full bg-gray-300" />
                <div className="w-2 h-2 rounded-full bg-gray-300" />
                <div className="w-2 h-2 rounded-full bg-gray-300" />
              </div>
            </div>
          </div>
          
          {/* Footer */}
          <p className="text-center text-indigo-200 text-sm mt-6">
            Built on Base • Privacy First • No Identity Stored
          </p>
        </div>
      </div>
    );
  }

  // Connected (via wallet or Mini App) - Show profile dashboard
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Profile Card */}
        <div className="bg-amber-50 rounded-3xl shadow-2xl overflow-hidden border-4 border-amber-100 mb-6">
          {/* Header with lines */}
          <div className="h-12 bg-gradient-to-r from-amber-200 via-amber-100 to-amber-200 relative">
            <div className="absolute inset-0 opacity-30">
              {[...Array(8)].map((_, i) => (
                <div 
                  key={i}
                  className="absolute w-full h-px bg-amber-400"
                  style={{ top: `${(i + 1) * 12}%` }}
                />
              ))}
            </div>
            {/* Identity badge */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 px-3 py-1 bg-white/80 rounded-lg text-sm font-mono text-gray-700 border border-amber-200 flex items-center gap-2">
              {isInMiniApp && fid && (
                <span className="text-purple-600">FID: {fid}</span>
              )}
              {address && (
                <span>{formatAddress(address)}</span>
              )}
            </div>
          </div>
          
          {/* Profile content */}
          <div className="p-6">
            <div className="flex items-center gap-4 mb-6">
              {/* Avatar - use PFP from Mini App context if available */}
              {pfpUrl ? (
                <img 
                  src={pfpUrl} 
                  alt="Profile" 
                  className="w-16 h-16 rounded-full shadow-lg object-cover border-2 border-indigo-200"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              )}
              
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900 font-serif">
                  {displayName ? `Welcome, ${displayName}!` : 'Welcome back!'}
                </h2>
                <p className="text-gray-600">Ready to earn with {APP_NAME}?</p>
                {isInMiniApp && (
                  <span className="inline-flex items-center gap-1 text-xs text-purple-600 mt-1">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    Connected via Base App
                  </span>
                )}
              </div>
              
              {isConnected && (
                <button
                  onClick={() => disconnect()}
                  className="px-4 py-2 text-sm text-gray-500 hover:text-red-600 transition-colors"
                >
                  Disconnect
                </button>
              )}
            </div>
            
            {/* Role Tabs */}
            <div className="flex gap-2 mb-6 p-1 bg-amber-100 rounded-xl">
              <button
                onClick={() => setActiveTab('participant')}
                className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'participant'
                    ? 'bg-white shadow-md text-indigo-700'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                📝 Participant
              </button>
              <button
                onClick={() => setActiveTab('company')}
                className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'company'
                    ? 'bg-white shadow-md text-indigo-700'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                📊 Company
              </button>
            </div>
            
            {/* Tab Content */}
            {activeTab === 'participant' ? (
              <div className="grid gap-4">
                <Link
                  href="/surveys"
                  className="p-6 bg-white rounded-2xl border-2 border-transparent hover:border-indigo-300 shadow-sm hover:shadow-lg transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-2xl shadow-md">
                      📝
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
                        Browse Surveys
                      </h3>
                      <p className="text-gray-600 text-sm">
                        Complete surveys and earn ETH rewards
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
                
                <Link
                  href="/my-surveys"
                  className="p-6 bg-white rounded-2xl border-2 border-transparent hover:border-indigo-300 shadow-sm hover:shadow-lg transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-2xl shadow-md">
                      💰
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
                        My Earnings
                      </h3>
                      <p className="text-gray-600 text-sm">
                        View completed surveys & track rewards
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4">
                <Link
                  href="/dashboard"
                  className="p-6 bg-white rounded-2xl border-2 border-transparent hover:border-indigo-300 shadow-sm hover:shadow-lg transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-400 to-purple-600 flex items-center justify-center text-2xl shadow-md">
                      📊
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
                        My Dashboard
                      </h3>
                      <p className="text-gray-600 text-sm">
                        Manage your surveys & view analytics
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
                
                <Link
                  href="/dashboard/create"
                  className="p-6 bg-white rounded-2xl border-2 border-transparent hover:border-indigo-300 shadow-sm hover:shadow-lg transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-pink-400 to-rose-600 flex items-center justify-center text-2xl shadow-md">
                      ✨
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
                        Create Survey
                      </h3>
                      <p className="text-gray-600 text-sm">
                        Launch a new incentivized survey
                      </p>
                    </div>
                    <svg className="w-6 h-6 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center">
            <div className="text-3xl mb-1">🔒</div>
            <div className="text-indigo-200 text-sm">100% Anonymous</div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center">
            <div className="text-3xl mb-1">⚡</div>
            <div className="text-indigo-200 text-sm">Instant Payouts</div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center">
            <div className="text-3xl mb-1">🔐</div>
            <div className="text-indigo-200 text-sm">No Data Stored</div>
          </div>
        </div>
      </div>
    </div>
  );
}
