'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { ArrowLeft, Shield, CheckCircle, Clock, AlertCircle, XCircle, Loader2, Users, Coins, Wallet } from 'lucide-react';
import { Survey, Answer } from '~/lib/db/schema';
import { SurveyForm } from '~/components/survey/SurveyForm';
import { useMiniAppContext } from '~/components/MiniAppReady';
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

/**
 * Eligibility check result from API
 */
interface EligibilityCheckResult {
  eligible: boolean;
  reason?: string;
  criteria?: {
    minFollowers?: number;
    minAccountAgeDays?: number;
    minCastCount?: number;
    channelId?: string;
    minChannelCasts?: number;
    mustBeChannelMember?: boolean;
    minTokenBalance?: string;
    tokenSymbol?: string;
  };
  alreadyParticipated?: boolean;
}

export default function SurveyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const surveyId = params.id as string;

  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { context, isInMiniApp: _isInMiniApp } = useMiniAppContext();
  const miniAppFid = context?.user?.fid;

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingAnswers, setPendingAnswers] = useState<Answer[] | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [authStep, setAuthStep] = useState<'none' | 'wallet' | 'submitting'>('none');

  // Eligibility state
  const [eligibilityChecking, setEligibilityChecking] = useState(false);
  const [eligibilityResult, setEligibilityResult] = useState<EligibilityCheckResult | null>(null);

  // Claim state
  const [claimData, setClaimData] = useState<{
    nonce: string;
    signature: string;
    rewardAmount: string;
  } | null>(null);
  const [claimLoading, _setClaimLoading] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    async function fetchSurvey() {
      try {
        const response = await fetch(`/api/surveys/${surveyId}`);
        const data = await response.json();

        if (data.success) {
          setSurvey(data.data);
        } else {
          setError(data.error);
        }
      } catch {
        setError('Failed to load quest');
      } finally {
        setLoading(false);
      }
    }
    fetchSurvey();
  }, [surveyId]);

  // Check eligibility when survey loads and user has FID
  useEffect(() => {
    async function checkEligibility() {
      if (!survey || !miniAppFid || survey.status !== 'ACTIVE') return;

      setEligibilityChecking(true);
      try {
        const response = await fetch(`/api/surveys/${surveyId}/eligibility`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fid: miniAppFid }),
        });

        const data = await response.json();
        if (data.success) {
          setEligibilityResult(data.data);
        }
      } catch (err) {
        console.error('Eligibility check failed:', err);
      } finally {
        setEligibilityChecking(false);
      }
    }

    checkEligibility();
  }, [survey, miniAppFid, surveyId]);

  // Local duplicate guard (client-side only).
  // Phase 1 forbids persistent identity storage on the server; this prevents accidental resubmits per wallet on this device.
  useEffect(() => {
    if (!surveyId || !address) return;
    try {
      const key = `fardata_participated_${surveyId}_${address.toLowerCase()}`;
      if (localStorage.getItem(key) === 'true') {
        setEligibilityResult(prev => prev ?? { eligible: false, reason: 'You have already participated in this quest', alreadyParticipated: true });
      }
    } catch {
      // ignore
    }
  }, [surveyId, address]);

  const submitResponse = useCallback(async (answers: Answer[], payoutAddress: string) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/surveys/${surveyId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          payoutAddress,
          fid: miniAppFid || null,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSubmitted(true);
        setPendingAnswers(null);

        // Claim signature is returned by submit endpoint (supports "Claim Later")
        if (data.data?.claim) {
          setClaimData(data.data.claim);

          // Persist locally so "My Earnings" can claim later (no server storage of identity)
          try {
            const key = 'fardata_pending_claims_v1';
            const wallet = (payoutAddress || '').toLowerCase();
            const existingRaw = localStorage.getItem(key);
            const existing = existingRaw ? JSON.parse(existingRaw) : [];
            const entry = {
              surveyId,
              wallet,
              nonce: data.data.claim.nonce,
              signature: data.data.claim.signature,
              rewardAmount: data.data.claim.rewardAmount,
              createdAt: Date.now(),
            };
            const next = Array.isArray(existing)
              ? [entry, ...existing.filter((e: any) => !(e?.surveyId === surveyId && e?.wallet === wallet))]
              : [entry];
            localStorage.setItem(key, JSON.stringify(next));
            localStorage.setItem(`fardata_participated_${surveyId}_${wallet}`, 'true');
          } catch {
            // ignore
          }
        }
      } else {
        setError(data.error || 'Failed to submit response');
        setAuthStep('none');
      }
    } catch {
      setError('Failed to submit response. Please try again.');
      setAuthStep('none');
    } finally {
      setIsSubmitting(false);
    }
  }, [surveyId, miniAppFid]);

  const handleFormSubmit = useCallback((answers: Answer[]) => {
    setPendingAnswers(answers);
    setError(null);

    if (!isConnected) {
      setAuthStep('wallet');
      connect({ connector: coinbaseWallet({ appName: 'FarData' }) });
    } else if (address) {
      setAuthStep('submitting');
      submitResponse(answers, address);
    }
  }, [isConnected, address, connect, submitResponse]);

  useEffect(() => {
    if (pendingAnswers && authStep === 'wallet' && isConnected && address) {
      setAuthStep('submitting');
      submitResponse(pendingAnswers, address);
    }
  }, [isConnected, authStep, pendingAnswers, address, submitResponse]);



  // Note: claim signature is produced at submit-time. We intentionally avoid regenerating it later
  // because we do not persist identity on the server in Phase 1.

  // Handle successful claim transaction
  const handleClaimSuccess = (response: { transactionReceipts: Array<{ transactionHash: string }> }) => {
    const txHash = response.transactionReceipts[0]?.transactionHash;
    if (txHash) {
      setClaimed(true);

      // Remove from local pending claims on success
      try {
        const key = 'fardata_pending_claims_v1';
        const wallet = (address || '').toLowerCase();
        const existingRaw = localStorage.getItem(key);
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const next = Array.isArray(existing)
          ? existing.filter((e: any) => !(e?.surveyId === surveyId && e?.wallet === wallet))
          : [];
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  };

  // Handle claim error
  const handleClaimError = (err: { message?: string }) => {
    setClaimError(err.message || 'Claim transaction failed');
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      </PageLayout>
    );
  }

  if (error && !survey) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <GlassCard className="text-center p-8 border-red-500/30">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => router.push('/quests')}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-white"
            >
              Back to Quests
            </button>
          </GlassCard>
        </div>
      </PageLayout>
    );
  }

  if (!survey) return null;

  if (submitted) {
    const rewardAmount = claimData?.rewardAmount || (parseFloat(survey.poolAmount) / survey.targetResponses).toFixed(6);
    const rewardAmountNum = parseFloat(rewardAmount);
    const hasReward = rewardAmountNum > 0 && !isNaN(rewardAmountNum);

    // Already claimed - show success
    if (claimed) {
      return (
        <PageLayout>
          <div className="min-h-[70vh] flex items-center justify-center">
            <GlassCard variant="glow" className="max-w-md w-full text-center p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-emerald-500" />
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/20">
                <Coins className="w-10 h-10 text-white" />
              </div>

              <h1 className="text-2xl font-bold text-white mb-2">Reward Claimed! 🎉</h1>
              <p className="text-gray-300 mb-6">
                You received <span className="font-bold text-green-400">{rewardAmount} ETH</span>
              </p>

              <div className="bg-green-500/10 p-4 rounded-xl border border-green-500/20 mb-6">
                <p className="text-sm text-green-400">
                  Transaction confirmed on Base Sepolia
                </p>
              </div>

              <button
                onClick={() => router.push('/quests')}
                className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-colors border border-white/10"
              >
                Explore More Quests
              </button>
            </GlassCard>
          </div>
        </PageLayout>
      );
    }

    return (
      <PageLayout>
        <div className="min-h-[70vh] flex items-center justify-center">
          <GlassCard variant="glow" className="max-w-md w-full text-center p-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary" />
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/20">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>

            <h1 className="text-2xl font-bold text-white mb-2">Response Submitted!</h1>
            {hasReward ? (
              <p className="text-gray-300 mb-4">
                Claim your reward of <span className="font-bold text-primary">{rewardAmount} ETH</span>
              </p>
            ) : (
              <p className="text-gray-300 mb-4">
                Thank you for participating! This quest has no reward configured.
              </p>
            )}

            <div className="bg-white/5 p-4 rounded-xl border border-white/5 mb-6 text-left">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-accent mt-0.5" />
                <p className="text-xs text-gray-400">
                  Your identity has been verified and <span className="text-white font-semibold">permanently disconnected</span> from your answers.
                </p>
              </div>
            </div>

            {/* Claim Section - Only show if reward > 0 */}
            {hasReward ? (
              <>
                {claimLoading ? (
                  <div className="flex items-center justify-center gap-2 py-4 text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Preparing claim...</span>
                  </div>
                ) : claimError ? (
                  <div className="mb-4">
                    <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-300 text-sm mb-3">
                      {claimError}
                    </div>
                    <button
                      onClick={() => window.location.reload()}
                      className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-colors border border-white/10"
                    >
                      Refresh
                    </button>
                  </div>
                ) : claimData ? (
                  <div className="space-y-4">
                    <Transaction
                      chainId={baseSepolia.id}
                      calls={[getClaimRewardCalldata(surveyId, claimData.nonce as `0x${string}`, claimData.signature as `0x${string}`)]}
                      onSuccess={handleClaimSuccess}
                      onError={handleClaimError}
                    >
                      <TransactionButton
                        text={`Claim ${rewardAmount} ETH`}
                        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-xl font-bold hover:shadow-lg hover:shadow-green-500/25 transition-all"
                      />
                      <TransactionStatus>
                        <TransactionStatusLabel />
                        <TransactionStatusAction />
                      </TransactionStatus>
                    </Transaction>

                    <p className="text-[10px] text-gray-500">
                      ⚠️ Base Sepolia Testnet
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2 py-4 text-gray-500">
                    <Wallet className="w-5 h-5" />
                    <span>Connect wallet to claim</span>
                  </div>
                )}
              </>
            ) : (
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-yellow-300 text-sm text-center mb-4">
                ⚠️ This quest has no reward configured. Your response has been recorded.
              </div>
            )}

            <button
              onClick={() => router.push('/quests')}
              className="w-full py-3 mt-4 bg-white/5 hover:bg-white/10 text-gray-400 rounded-xl font-medium transition-colors border border-white/5 text-sm"
            >
              Claim Later
            </button>
          </GlassCard>
        </div>
      </PageLayout>
    );
  }

  // Checking if status check works - seems correct based on original file
  if (survey.status !== 'ACTIVE') {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <GlassCard className="text-center p-8 max-w-md w-full">
            <Clock className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">Quest Not Available</h1>
            <p className="text-gray-400 mb-6">This quest is currently {survey.status.toLowerCase()}.</p>
            <button
              onClick={() => router.push('/quests')}
              className="px-6 py-2 bg-primary text-black font-bold rounded-xl hover:bg-primary/90 transition-colors"
            >
              Explore Active Quests
            </button>
          </GlassCard>
        </div>
      </PageLayout>
    )
  }

  const rewardAmount = (parseFloat(survey.poolAmount) / survey.targetResponses).toFixed(6);

  return (
    <PageLayout maxWidth="2xl">
      <button
        onClick={() => router.push('/quests')}
        className="text-gray-400 hover:text-white mb-6 inline-flex items-center gap-2 hover:bg-white/5 py-1 px-3 rounded-lg transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Quests
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-2">{survey.title}</h1>
        {survey.description && <p className="text-gray-400">{survey.description}</p>}
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <span className="px-3 py-1 bg-primary/20 text-primary border border-primary/30 rounded-full text-sm font-bold shadow-[0_0_10px_rgba(0,240,255,0.2)]">
          💰 {rewardAmount} {survey.poolToken}
        </span>
        <span className="px-3 py-1 bg-white/10 text-gray-300 border border-white/10 rounded-full text-sm">
          📊 {survey.currentResponses} / {survey.targetResponses}
        </span>
      </div>

      {/* Eligibility Status Card */}
      {miniAppFid && (
        <GlassCard className="mb-6 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-white">Eligibility Check</h3>
          </div>

          {eligibilityChecking ? (
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Checking your eligibility...</span>
            </div>
          ) : eligibilityResult ? (
            <div>
              {eligibilityResult.eligible ? (
                <div className="flex items-center gap-2 text-green-400 mb-2">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">You are eligible!</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-red-400 mb-2">
                  <XCircle className="w-5 h-5" />
                  <span className="font-medium">Not Eligible</span>
                </div>
              )}

              {eligibilityResult.reason && !eligibilityResult.eligible && (
                <p className="text-sm text-gray-400 mb-3 pl-7">
                  {eligibilityResult.reason}
                </p>
              )}

              {/* Show criteria requirements */}
              {eligibilityResult.criteria && Object.keys(eligibilityResult.criteria).length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <p className="text-xs text-gray-500 mb-2">Requirements:</p>
                  <div className="flex flex-wrap gap-2">
                    {eligibilityResult.criteria.minFollowers !== undefined && (
                      <span className="px-2 py-1 bg-white/5 border border-white/10 rounded text-xs text-gray-300">
                        👥 {eligibilityResult.criteria.minFollowers}+ followers
                      </span>
                    )}
                    {eligibilityResult.criteria.minAccountAgeDays !== undefined && (
                      <span className="px-2 py-1 bg-white/5 border border-white/10 rounded text-xs text-gray-300">
                        📅 {eligibilityResult.criteria.minAccountAgeDays}+ days old
                      </span>
                    )}
                    {eligibilityResult.criteria.minCastCount !== undefined && (
                      <span className="px-2 py-1 bg-white/5 border border-white/10 rounded text-xs text-gray-300">
                        📝 {eligibilityResult.criteria.minCastCount}+ casts
                      </span>
                    )}
                    {eligibilityResult.criteria.channelId && (
                      <span className="px-2 py-1 bg-white/5 border border-white/10 rounded text-xs text-gray-300">
                        📢 /{eligibilityResult.criteria.channelId}
                        {eligibilityResult.criteria.mustBeChannelMember && ' member'}
                        {eligibilityResult.criteria.minChannelCasts !== undefined && ` (${eligibilityResult.criteria.minChannelCasts}+ casts)`}
                      </span>
                    )}
                    {eligibilityResult.criteria.minTokenBalance && eligibilityResult.criteria.tokenSymbol && (
                      <span className="px-2 py-1 bg-accent/20 border border-accent/30 rounded text-xs text-accent flex items-center gap-1">
                        <Coins className="w-3 h-3" />
                        {eligibilityResult.criteria.minTokenBalance}+ {eligibilityResult.criteria.tokenSymbol}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              Connect via Farcaster to check eligibility
            </p>
          )}
        </GlassCard>
      )}

      {/* Auth Step */}
      {authStep !== 'none' && (
        <GlassCard className="mb-6 p-4 flex items-center gap-3 animate-pulse">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-white font-medium">
            {authStep === 'wallet' && 'Connecting wallet...'}
            {authStep === 'submitting' && 'Submitting response...'}
          </span>
        </GlassCard>
      )}

      {error && (
        <GlassCard className="mb-6 p-4 border-red-500/30 bg-red-500/10 text-red-200 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </GlassCard>
      )}

      <GlassCard variant="default" className="p-8">
        {/* Show form only if eligible or eligibility not checked yet */}
        {eligibilityResult && !eligibilityResult.eligible ? (
          <div className="text-center py-8">
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Cannot Participate</h3>
            <p className="text-gray-400 mb-4">
              {eligibilityResult.reason || 'You do not meet the eligibility requirements for this quest.'}
            </p>
            <button
              onClick={() => router.push('/surveys')}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
            >
              Explore Other Quests
            </button>
          </div>
        ) : (
          <SurveyForm
            survey={survey}
            onSubmit={handleFormSubmit}
            isSubmitting={isSubmitting || authStep !== 'none' || eligibilityChecking}
          />
        )}
      </GlassCard>

      <div className="mt-8 text-center">
        <p className="text-xs text-gray-500 flex items-center justify-center gap-2">
          <Shield className="w-3 h-3" />
          Privacy Protected: Your identity is used for eligibility only.
        </p>
      </div>
    </PageLayout>
  );
}
