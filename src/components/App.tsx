'use client';

import { useState, useEffect } from 'react';
import { useAccount, useConnect } from 'wagmi';
import { useMiniAppContext } from './MiniAppReady';
import { WelcomeScreen } from '~/components/WelcomeScreen';
import { Dashboard } from '~/components/Dashboard';

// Local storage key for tracking user acceptance
const ACCEPTED_KEY = 'fardata_accepted';

/**
 * Main App Controller
 * 
 * Per docs/llms-full.txt:
 * "Defer authentication: Let users explore and reach first value before prompting to connect or sign.
 *  Gate only when action requires identity, balance, or write access."
 * 
 * Mini app içinde:
 * - FID zaten mevcut (context'ten)
 * - Cüzdan sadece ödeme zamanı istenir
 * - Kullanıcı WelcomeScreen'de kabul eder, sonra Dashboard'a geçer
 */
export default function App() {
  const { address, isConnected } = useAccount();
  const { isPending } = useConnect();

  // Get Mini App context (user info from Base App)
  const { context, isInMiniApp, isReady } = useMiniAppContext();

  // Track if user has accepted the welcome screen (for mini app flow)
  const [hasAccepted, setHasAccepted] = useState<boolean | null>(null);

  // Check acceptance on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const accepted = localStorage.getItem(ACCEPTED_KEY) === 'true';
      setHasAccepted(accepted);
    }
  }, []);

  // User info from Mini App context
  const miniAppUser = context?.user;
  const displayName = miniAppUser?.displayName || miniAppUser?.username;
  const pfpUrl = miniAppUser?.pfpUrl;
  const fid = miniAppUser?.fid;

  // Handle accept from WelcomeScreen
  const handleAccept = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACCEPTED_KEY, 'true');
    }
    setHasAccepted(true);
  };

  // Determine if user has access:
  // - Web: Connected wallet
  // - Mini App: Has FID AND has accepted welcome screen
  const hasAccess = isConnected || (isInMiniApp && !!fid && hasAccepted === true);

  // Loading state
  // Only block on MiniKit readiness inside the Mini App host.
  // On web, `isFrameReady` may stay false forever (there is no host to acknowledge readiness).
  if (isInMiniApp && !isReady && !isConnected) {
    return (
      <div className="min-h-screen bg-[#050510] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="text-primary text-sm font-medium animate-pulse">Initializing FarData...</div>
        </div>
      </div>
    );
  }

  // Wait for acceptance check to complete
  if (hasAccepted === null && isInMiniApp) {
    return (
      <div className="min-h-screen bg-[#050510] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // Router
  if (!hasAccess) {
    return (
      <WelcomeScreen 
        isPending={isPending} 
        isInMiniApp={isInMiniApp}
        onAccept={handleAccept}
      />
    );
  }

  return (
    <Dashboard
      pfpUrl={pfpUrl}
      displayName={displayName}
      fid={fid}
      address={address}
      isInMiniApp={isInMiniApp}
      isConnected={isConnected}
    />
  );
}
