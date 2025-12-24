'use client';

import { useAccount, useConnect } from 'wagmi';
import { useMiniAppContext } from './MiniAppReady';
import { WelcomeScreen } from '~/components/WelcomeScreen';
import { Dashboard } from '~/components/Dashboard';

/**
 * Main App Controller
 * 
 * Manages the state between Welcome Screen (Unauthenticated) and Dashboard (Authenticated).
 * Now significantly simplified by delegating UI to specialized components.
 */
export default function App() {
  const { address, isConnected } = useAccount();
  const { isPending } = useConnect();

  // Get Mini App context (user info from Base App)
  const { context, isInMiniApp, isReady } = useMiniAppContext();

  // User info from Mini App context
  const miniAppUser = context?.user;
  const displayName = miniAppUser?.displayName || miniAppUser?.username;
  const pfpUrl = miniAppUser?.pfpUrl;
  const fid = miniAppUser?.fid;

  // Determine if user is "connected" (either via wallet or Mini App context)
  const hasAccess = isConnected || (isInMiniApp && fid);

  // Loading state
  if (!isReady && !isConnected) {
    return (
      <div className="min-h-screen bg-[#050510] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="text-primary text-sm font-medium animate-pulse">Initializing FarData...</div>
        </div>
      </div>
    );
  }

  // Router
  if (!hasAccess) {
    return (
      <WelcomeScreen isPending={isPending} isInMiniApp={isInMiniApp} />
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
