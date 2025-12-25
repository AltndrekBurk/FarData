'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Shield, Trash2, Zap, ExternalLink, ArrowLeft, ArrowRight, Wallet, Coins } from 'lucide-react';
import { PageLayout } from '~/components/ui/PageLayout';
import { GlassCard } from '~/components/ui/GlassCard';
import {
  Transaction,
  TransactionButton,
  TransactionStatus,
  TransactionStatusLabel,
  TransactionStatusAction,
} from '@coinbase/onchainkit/transaction';
import { baseSepolia } from 'viem/chains';
import { getClaimRewardCalldata } from '~/lib/contracts/surveyPool';

type PendingClaim = {
  surveyId: string;
  wallet: string; // lowercased (local-only)
  nonce: `0x${string}`;
  signature: `0x${string}`;
  rewardAmount: string;
  createdAt: number;
};

const PENDING_KEY = 'fardata_pending_claims_v1';

export default function MySurveysPage() {
  const { address, isConnected } = useAccount();
  const { connect, isPending } = useConnect();

  const [pending, setPending] = useState<PendingClaim[]>([]);

  const walletLower = useMemo(() => (address ? address.toLowerCase() : null), [address]);

  useEffect(() => {
    if (!walletLower) return;
    try {
      const raw = localStorage.getItem(PENDING_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const all: PendingClaim[] = Array.isArray(parsed) ? parsed : [];
      setPending(all.filter(p => p?.wallet === walletLower));
    } catch {
      setPending([]);
    }
  }, [walletLower]);

  const removePending = (surveyId: string) => {
    if (!walletLower) return;
    try {
      const raw = localStorage.getItem(PENDING_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const all: PendingClaim[] = Array.isArray(parsed) ? parsed : [];
      const next = all.filter(p => !(p?.wallet === walletLower && p?.surveyId === surveyId));
      localStorage.setItem(PENDING_KEY, JSON.stringify(next));
      setPending(next.filter(p => p?.wallet === walletLower));
    } catch {
      // ignore
    }
  };

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto py-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-white">My Earnings</h1>
          <Link
            href="/"
            className="px-4 py-2 text-gray-400 hover:text-white transition-colors flex items-center gap-2 hover:bg-white/5 rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
        </div>

        {/* Claim Later Box */}
        <GlassCard variant="default" className="p-6 mb-6 border border-white/10">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <Coins className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Claim Later</h2>
                <p className="text-sm text-gray-400">
                  If you skipped claiming after a quest, you can claim from the contract here.
                </p>
              </div>
            </div>

            {!isConnected ? (
              <button
                onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
                disabled={isPending}
                className="px-4 py-2 bg-primary text-black font-bold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60 inline-flex items-center gap-2"
              >
                <Wallet className="w-4 h-4" />
                {isPending ? 'Connecting...' : 'Connect Wallet'}
              </button>
            ) : (
              <div className="text-xs text-gray-500 font-mono">
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </div>
            )}
          </div>

          {!isConnected ? (
            <p className="text-sm text-gray-500">
              Connect your wallet to see pending claims stored on this device.
            </p>
          ) : pending.length === 0 ? (
            <p className="text-sm text-gray-500">
              No pending claims found on this device for your wallet.
            </p>
          ) : (
            <div className="space-y-3">
              {pending.map((c) => (
                <div key={`${c.surveyId}-${c.wallet}`} className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm text-gray-300 font-medium">
                        Quest ID: <span className="font-mono text-gray-400">{c.surveyId.slice(0, 8)}…</span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Reward: <span className="text-green-400 font-semibold">{c.rewardAmount} ETH</span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <Transaction
                        chainId={baseSepolia.id}
                        calls={[getClaimRewardCalldata(c.surveyId, c.nonce, c.signature)]}
                        onSuccess={() => removePending(c.surveyId)}
                      >
                        <TransactionButton
                          text={`Claim ${c.rewardAmount} ETH`}
                          className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-green-500/25 transition-all"
                        />
                        <TransactionStatus>
                          <TransactionStatusLabel />
                          <TransactionStatusAction />
                        </TransactionStatus>
                      </Transaction>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => removePending(c.surveyId)}
                      className="text-xs px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              <p className="text-[10px] text-gray-500">
                ⚠️ Claims are saved locally (privacy-first). If you switch devices/browsers, you won&apos;t see them here.
              </p>
            </div>
          )}
        </GlassCard>

        {/* Privacy First Card */}
        <GlassCard variant="glow" className="p-8 text-center mb-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_30px_rgba(112,0,255,0.3)] animate-float">
            <Shield className="w-10 h-10 text-white" />
          </div>

          <h2 className="text-2xl font-bold text-white mb-4">
            Privacy First Design
          </h2>

          <p className="text-gray-300 mb-8 leading-relaxed max-w-xl mx-auto">
            FarData is built with <span className="font-semibold text-primary">complete privacy</span> in mind.
            Your quest responses are stored <span className="font-semibold text-white">anonymously</span> —
            we never link your wallet address or Farcaster identity to your answers.
          </p>

          <div className="bg-white/5 rounded-2xl p-6 mb-6 text-left border border-white/10">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              What this means
            </h3>
            <ul className="space-y-4 text-gray-400">
              <li className="flex items-start gap-3">
                <div className="mt-1 w-4 h-4 rounded-full border border-accent/50 flex items-center justify-center text-accent text-[10px]">✓</div>
                <span>Your Farcaster identity (FID) is used only for eligibility verification, then <span className="text-gray-200">immediately deleted</span></span>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 w-4 h-4 rounded-full border border-accent/50 flex items-center justify-center text-accent text-[10px]">✓</div>
                <span>Your wallet address is used only to send your reward, then <span className="text-gray-200">never stored</span></span>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 w-4 h-4 rounded-full border border-accent/50 flex items-center justify-center text-accent text-[10px]">✓</div>
                <span>No one — including companies — can see which quests you completed</span>
              </li>
            </ul>
          </div>

          <GlassCard variant="dark" className="p-6 mb-8 text-left">
            <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent" /> Track Your Earnings
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              After completing a quest, you&apos;ll receive a transaction hash.
              Use it to track your payment on Base:
            </p>
            <a
              href="https://basescan.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-primary rounded-xl transition-all border border-white/5 hover:border-primary/20 text-sm"
            >
              <ExternalLink className="w-4 h-4" />
              View on BaseScan
            </a>
          </GlassCard>

          <Link
            href="/quests"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-secondary to-primary text-white rounded-xl font-bold shadow-lg shadow-purple-900/20 hover:shadow-purple-900/40 hover:scale-[1.02] transition-all"
          >
            Browse Quests
            <ArrowRight className="w-5 h-5" />
          </Link>
        </GlassCard>

        {/* Why Privacy Matters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <GlassCard variant="dark" className="p-5 text-center hover:bg-white/5 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mx-auto mb-3 text-2xl">
              <Shield className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="font-medium text-white mb-1">No Tracking</h3>
            <p className="text-xs text-gray-500">
              Identity never linked to responses
            </p>
          </GlassCard>

          <GlassCard variant="dark" className="p-5 text-center hover:bg-white/5 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mx-auto mb-3 text-2xl">
              <Trash2 className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="font-medium text-white mb-1">Instant Deletion</h3>
            <p className="text-xs text-gray-500">
              Data deleted after verification
            </p>
          </GlassCard>

          <GlassCard variant="dark" className="p-5 text-center hover:bg-white/5 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mx-auto mb-3 text-2xl">
              <Zap className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="font-medium text-white mb-1">Direct Payments</h3>
            <p className="text-xs text-gray-500">
              Sent straight to your wallet
            </p>
          </GlassCard>
        </div>
      </div>
    </PageLayout>
  );
}
