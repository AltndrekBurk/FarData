'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Plus, Home, BarChart, Lock, Zap, Target } from 'lucide-react';
import { Survey } from '~/lib/db/schema';
import { SurveyCard } from '~/components/survey/SurveyCard';
import { PageLayout } from '~/components/ui/PageLayout';
import { GlassCard } from '~/components/ui/GlassCard';

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();

  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSurveys() {
      if (!address) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/surveys?owner=${address}`);
        const data = await response.json();

        if (data.success) {
          setSurveys(data.data);
        } else {
          setError(data.error);
        }
      } catch (_err) {
        setError('Failed to load quests');
      } finally {
        setLoading(false);
      }
    }

    if (isConnected && address) {
      fetchSurveys();
    } else {
      setLoading(false);
    }
  }, [isConnected, address]);

  // Wallet not connected
  if (!isConnected) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <GlassCard variant="glow" className="text-center p-8 max-w-sm w-full">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-6">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Connect Wallet
            </h2>
            <p className="text-gray-400 mb-8">
              Connect to access your research dashboard
            </p>
            <button
              onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
              className="w-full py-3 bg-primary text-black font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
            >
              Connect Wallet
            </button>
          </GlassCard>
        </div>
      </PageLayout>
    );
  }

  if (loading) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout maxWidth="xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Mission Control</h1>
          <p className="text-sm text-gray-400 font-mono bg-white/5 py-1 px-3 rounded-full inline-block border border-white/5">
            {address?.slice(0, 6)}...{address?.slice(-4)}
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/"
            className="px-4 py-2 text-gray-400 hover:text-white transition-colors flex items-center gap-2 hover:bg-white/5 rounded-xl border border-transparent hover:border-white/10"
          >
            <Home className="w-4 h-4" /> Home
          </Link>
          <Link
            href="/dashboard/create"
            className="px-4 py-2 bg-primary text-black font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center gap-2 shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> New Quest
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-200">
          {error}
        </div>
      )}

      {surveys.length === 0 ? (
        <GlassCard variant="default" className="text-center py-20 border-white/5 bg-white/[0.02]">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center mx-auto mb-6 shadow-xl border border-white/5">
            <Target className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            No Active Missions
          </h2>
          <p className="text-gray-400 mb-8 max-w-sm mx-auto">
            You haven&apos;t deployed any data missions yet. Launch your first quest to collect Farcaster intel.
          </p>
          <Link
            href="/dashboard/create"
            className="px-8 py-4 bg-white text-black font-black rounded-2xl shadow-xl shadow-primary/10 hover:shadow-primary/30 hover:bg-primary transition-all inline-flex items-center gap-2 group"
          >
            <Zap className="w-5 h-5 fill-current" /> Launch New Mission
          </Link>
        </GlassCard>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {surveys.map(survey => (
            <Link
              key={survey.id}
              href={`/dashboard/${survey.id}`}
              className="block"
            >
              <SurveyCard survey={survey} isResearcherView={true} />
            </Link>
          ))}
        </div>
      )}
    </PageLayout>
  );
}
