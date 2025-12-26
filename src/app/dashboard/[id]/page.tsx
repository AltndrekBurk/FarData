'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { ArrowLeft, Users, CheckCircle, AlertCircle } from 'lucide-react';
import { Survey, SurveyAnalytics, SurveyStatus } from '~/lib/db/schema';
import { SurveyStats } from '~/components/dashboard/SurveyStats';
import { QuestionStats } from '~/components/dashboard/QuestionStats';
import { FundPool } from '~/components/survey/FundPool';
import { PageLayout } from '~/components/ui/PageLayout';
import { GlassCard } from '~/components/ui/GlassCard';

export default function SurveyAnalyticsPage() {
  const params = useParams();
  const surveyId = params.id as string;
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [analytics, setAnalytics] = useState<SurveyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [shareLocked, setShareLocked] = useState<{
    header: string;
    stats: string;
    eligibility: string;
    privacy: string;
    poweredBy: string;
  } | null>(null);
  const [shareResultLine, setShareResultLine] = useState<string>('');
  const [shareQuestion, setShareQuestion] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const composeShareText = () => {
    if (!shareLocked) return '';
    const lines = [
      shareLocked.header,
      '',
      shareLocked.stats,
      '',
      shareQuestion ? `Question:\n${shareQuestion}` : null,
      shareQuestion ? '' : null,
      shareResultLine?.trim() ? shareResultLine.trim() : 'Result:\n➡️ (add one headline from your result preview)',
      '',
      shareLocked.eligibility,
      shareLocked.privacy,
      shareLocked.poweredBy,
    ].filter(Boolean) as string[];
    return lines.join('\n');
  };

  const fetchData = useCallback(async () => {
    if (!address) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const surveyRes = await fetch(`/api/surveys/${surveyId}`);
      const surveyData = await surveyRes.json();

      if (!surveyData.success) {
        setError(surveyData.error);
        setLoading(false);
        return;
      }

      setSurvey(surveyData.data);

      const surveyOwner = surveyData.data.ownerAddress?.toLowerCase();
      const userAddress = address.toLowerCase();

      if (surveyOwner !== userAddress) {
        setIsOwner(false);
        setError('Unauthorized: You do not own this quest');
        setLoading(false);
        return;
      }

      setIsOwner(true);

      const analyticsRes = await fetch(`/api/surveys/${surveyId}/analytics?wallet=${address}`);
      const analyticsData = await analyticsRes.json();

      if (analyticsData.success) {
        setAnalytics(analyticsData.data);
      } else {
        // Analytics errors are non-blocking for DRAFT/PENDING_PAYMENT surveys
        // Only log to console, don't set error state
        console.log('[Dashboard] Analytics not available:', analyticsData.error);
      }
    } catch (_err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [surveyId, address]);

  useEffect(() => {
    if (isConnected && address) {
      fetchData();
    }
  }, [surveyId, isConnected, address, fetchData]);

  const handleFunded = async (txHash: string) => {
    console.log('[Dashboard] handleFunded called with txHash:', txHash);
    
    if (!txHash || !txHash.startsWith('0x')) {
      console.error('[Dashboard] Invalid txHash:', txHash);
      setError('Invalid transaction hash');
      return;
    }
    
    try {
      console.log('[Dashboard] Calling /api/surveys/${surveyId}/fund with txHash:', txHash);
      const response = await fetch(`/api/surveys/${surveyId}/fund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txHash }),
      });

      const data = await response.json();
      console.log('[Dashboard] Fund API response:', data);
      
      if (data.success) {
        console.log('[Dashboard] Funding confirmed, refreshing data...');
        await fetchData();
      } else {
        console.error('[Dashboard] Fund API error:', data.error);
        setError(data.error || 'Failed to confirm funding');
      }
    } catch (err) {
      console.error('[Dashboard] Error in handleFunded:', err);
      setError(`Failed to confirm funding: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleSubmitForPayment = async () => {
    try {
      const poolAmount = parseFloat(survey?.poolAmount || '0');
      const action = poolAmount === 0 ? 'activateFreeSurvey' : 'submitForPayment';

      const response = await fetch(`/api/surveys/${surveyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });

      const data = await response.json();
      if (data.success) {
        fetchData();
      } else {
        setError(data.error);
      }
    } catch (_err) {
      setError('Failed to submit for payment');
    }
  };

  const handleClose = async () => {
    if (!confirm('Are you sure you want to close this quest?')) return;

    try {
      const response = await fetch(`/api/surveys/${surveyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close' }),
      });

      const data = await response.json();
      if (data.success) {
        fetchData();
      } else {
        setError(data.error);
      }
    } catch (_err) {
      setError('Failed to close quest');
    }
  };

  if (!isConnected) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <GlassCard variant="glow" className="text-center p-8 max-w-md w-full">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-6">
              <ArrowLeft className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Connect Wallet
            </h2>
            <p className="text-gray-400 mb-6">
              Connect your wallet to access quest analytics. Only the quest owner can view results.
            </p>
            <button
              onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
              className="w-full py-3 bg-primary text-black font-bold rounded-xl hover:bg-primary/90 transition-colors"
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

  if (!isOwner && survey) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <GlassCard variant="glow" className="text-center p-8 max-w-md w-full border-red-500/30">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Unauthorized</h2>
            <p className="text-gray-400 mb-6">You do not own this quest.</p>
            <Link href="/dashboard" className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors">
              Back to Dashboard
            </Link>
          </GlassCard>
        </div>
      </PageLayout>
    );
  }

  if (!survey) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-400 mb-4">{error || 'Quest not found'}</p>
            <Link href="/dashboard" className="text-primary hover:text-white transition-colors">Back to Dashboard</Link>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout maxWidth="xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <Link
            href="/dashboard"
            className="text-gray-400 hover:text-white mb-4 inline-flex items-center gap-2 hover:bg-white/5 py-1 px-3 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <h1 className="text-3xl font-bold text-white mt-2">
            {survey.title}
          </h1>
          {survey.description && (
            <p className="text-gray-400 mt-1">{survey.description}</p>
          )}
        </div>

        <div className="flex gap-2">
          {survey.status === SurveyStatus.DRAFT && (
            <button
              onClick={handleSubmitForPayment}
              className="px-6 py-2.5 bg-primary text-black font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
            >
              {parseFloat(survey.poolAmount) === 0 ? 'Activate Quest' : 'Ready to Fund'}
            </button>
          )}
          {survey.status === SurveyStatus.ACTIVE && (
            <button
              onClick={handleClose}
              className="px-6 py-2.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all"
            >
              Close Quest
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <GlassCard className="mb-6 p-4 border-red-500/30 bg-red-500/10 text-red-200 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          {error}
        </GlassCard>
      )}

      {/* Pending Payment */}
      {survey.status === SurveyStatus.PENDING_PAYMENT && (
        <div className="mb-8">
          <FundPool survey={survey} onFunded={handleFunded} />
        </div>
      )}

      {/* Stats */}
      {analytics && (
        <div className="space-y-8">
          <SurveyStats survey={survey} analytics={analytics} />

          {/* Result Preview + Share */}
          {survey.status === SurveyStatus.CLOSED && analytics.responseCount > 0 && (
            <GlassCard className="p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Result Preview</h2>
                  <p className="text-sm text-gray-400">
                    Aggregate-only. Organic • Rewarded • Eligibility checked • No identity stored.
                  </p>
                </div>

                <button
                  onClick={async () => {
                    if (!address) return;
                    setShareLoading(true);
                    setShareError(null);
                    try {
                      const res = await fetch(`/api/surveys/${surveyId}/share`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ wallet: address }),
                      });
                      const data = await res.json();
                      if (!data.success) {
                        setShareError(data.error || 'Failed to generate share draft');
                        return;
                      }
                      setShareLocked(data.data.locked);
                      setShareQuestion(data.data.question || null);
                      setShareResultLine(data.data.defaultResultLine || '');

                      // Open composer immediately with locked+default text
                      const composed = data.data.composed || '';
                      const url = `https://warpcast.com/~/compose?text=${encodeURIComponent(composed)}`;
                      window.open(url, '_blank', 'noopener,noreferrer');
                    } catch (_e) {
                      setShareError('Failed to generate share draft');
                    } finally {
                      setShareLoading(false);
                    }
                  }}
                  className="px-4 py-2 bg-primary text-black font-bold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60"
                  disabled={shareLoading}
                >
                  {shareLoading ? 'Preparing...' : 'Share Results'}
                </button>
              </div>

              {shareError && (
                <div className="mb-4 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                  {shareError}
                </div>
              )}

              {shareLocked && (
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-400 mb-2">
                    Auto-generated cast draft (locked stats + editable result)
                  </label>

                  <div className="w-full p-3 bg-black/30 border border-white/10 rounded-xl text-sm text-gray-200 whitespace-pre-wrap">
                    {composeShareText()}
                  </div>

                  <div className="mt-3">
                    <label className="block text-xs font-medium text-gray-400 mb-2">
                      Edit Result (only)
                    </label>
                    <textarea
                      value={shareResultLine}
                      onChange={(e) => setShareResultLine(e.target.value)}
                      className="w-full min-h-[110px] p-3 bg-black/20 border border-white/10 rounded-xl text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      placeholder="Result:\n➡️ 68% prefer Option A"
                    />
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(composeShareText());
                        } catch {
                          // ignore
                        }
                      }}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white text-sm transition-colors"
                    >
                      Copy
                    </button>
                    <button
                      onClick={() => {
                        const url = `https://warpcast.com/~/compose?text=${encodeURIComponent(composeShareText())}`;
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white text-sm transition-colors"
                    >
                      Open Composer
                    </button>
                  </div>
                </div>
              )}

              <QuestionStats survey={survey} questionStats={analytics.questionStats} />
            </GlassCard>
          )}

          {/* Participant Quality */}
          {analytics.participantQuality && (
            <GlassCard className="p-6">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" /> Participant Quality
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="p-4 bg-primary/10 rounded-xl border border-primary/20">
                  <p className="text-sm text-primary font-medium">Total Participants</p>
                  <p className="text-2xl font-bold text-white">
                    {analytics.participantQuality.totalParticipants}
                  </p>
                </div>

                {analytics.participantQuality.eligibilityCriteria && (
                  <div className="p-4 bg-green-500/10 rounded-xl border border-green-500/20 col-span-2">
                    <p className="text-sm text-green-400 font-medium mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" /> Eligibility Applied
                    </p>
                    <ul className="text-sm text-green-300 space-y-1">
                      {analytics.participantQuality.eligibilityCriteria.minFollowers !== undefined &&
                        analytics.participantQuality.eligibilityCriteria.minFollowers > 0 && (
                          <li>• Min {analytics.participantQuality.eligibilityCriteria.minFollowers} followers</li>
                        )}
                      {analytics.participantQuality.eligibilityCriteria.minAccountAgeDays !== undefined &&
                        analytics.participantQuality.eligibilityCriteria.minAccountAgeDays > 0 && (
                          <li>• Account min {analytics.participantQuality.eligibilityCriteria.minAccountAgeDays} days old</li>
                        )}
                      {analytics.participantQuality.eligibilityCriteria.minCastCount !== undefined &&
                        analytics.participantQuality.eligibilityCriteria.minCastCount > 0 && (
                          <li>• Min {analytics.participantQuality.eligibilityCriteria.minCastCount} casts</li>
                        )}
                      {analytics.participantQuality.eligibilityCriteria.channelId && (
                        <>
                          <li className="font-medium">• Channel: /{analytics.participantQuality.eligibilityCriteria.channelId}</li>
                          {analytics.participantQuality.eligibilityCriteria.minChannelCasts !== undefined &&
                            analytics.participantQuality.eligibilityCriteria.minChannelCasts > 0 && (
                              <li className="ml-4">→ Min {analytics.participantQuality.eligibilityCriteria.minChannelCasts} channel casts</li>
                            )}
                        </>
                      )}
                    </ul>
                  </div>
                )}

                {!analytics.participantQuality.eligibilityCriteria && (
                  <div className="p-4 bg-white/5 rounded-xl col-span-2 border border-white/5">
                    <p className="text-sm text-gray-400">No eligibility criteria applied</p>
                    <p className="text-xs text-gray-500 mt-1">Open to all Farcaster users</p>
                  </div>
                )}
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* Status info */}
      {survey.status === SurveyStatus.DRAFT && (
        <GlassCard className="mt-8 p-6 bg-yellow-500/5 border-yellow-500/20">
          <h3 className="font-medium text-yellow-500 mb-2">Draft Mode</h3>
          <p className="text-yellow-200/70 text-sm">
            This quest is not yet active. Click &quot;Ready to Fund&quot; when you&apos;re ready to fund the pool.
          </p>
        </GlassCard>
      )}

      {survey.status === SurveyStatus.CLOSED && (
        <GlassCard className="mt-8 p-6 bg-white/5 border-white/10">
          <h3 className="font-medium text-gray-300 mb-2">Quest Closed</h3>
          <p className="text-gray-500 text-sm">
            This quest is no longer accepting responses.
            {survey.closedAt && ` Closed on ${new Date(survey.closedAt).toLocaleDateString()}`}
          </p>
        </GlassCard>
      )}
    </PageLayout>
  );
}
