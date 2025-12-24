'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Survey, SurveyAnalytics, SurveyStatus } from '~/lib/db/schema';
import { SurveyStats } from '~/components/dashboard/SurveyStats';
import { QuestionStats } from '~/components/dashboard/QuestionStats';
import { FundPool } from '~/components/survey/FundPool';

/**
 * Survey analytics page.
 * Shows aggregated survey results for companies.
 * Requires wallet connection and ownership verification.
 */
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
  
  const fetchData = async () => {
    if (!address) {
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      
      // Fetch survey first
      const surveyRes = await fetch(`/api/surveys/${surveyId}`);
      const surveyData = await surveyRes.json();
      
      if (!surveyData.success) {
        setError(surveyData.error);
        setLoading(false);
        return;
      }
      
      setSurvey(surveyData.data);
      
      // Check ownership
      const surveyOwner = surveyData.data.ownerAddress?.toLowerCase();
      const userAddress = address.toLowerCase();
      
      if (surveyOwner !== userAddress) {
        setIsOwner(false);
        setError('Unauthorized: You do not own this survey');
        setLoading(false);
        return;
      }
      
      setIsOwner(true);
      
      // Fetch analytics with wallet address for auth
      const analyticsRes = await fetch(`/api/surveys/${surveyId}/analytics?wallet=${address}`);
      const analyticsData = await analyticsRes.json();
      
      if (analyticsData.success) {
        setAnalytics(analyticsData.data);
      } else if (analyticsData.error) {
        setError(analyticsData.error);
      }
    } catch (_err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (isConnected && address) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surveyId, isConnected, address]);
  
  const handleFunded = async (txHash: string) => {
    try {
      const response = await fetch(`/api/surveys/${surveyId}/fund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txHash }),
      });
      
      const data = await response.json();
      if (data.success) {
        // Refresh data
        fetchData();
      } else {
        setError(data.error);
      }
    } catch (_err) {
      setError('Failed to confirm funding');
    }
  };
  
  const handleSubmitForPayment = async () => {
    try {
      const response = await fetch(`/api/surveys/${surveyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submitForPayment' }),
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
    if (!confirm('Are you sure you want to close this survey?')) return;
    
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
      setError('Failed to close survey');
    }
  };
  
  // Test mode: Skip payment and activate directly
  const handleTestActivate = async () => {
    try {
      const response = await fetch(`/api/surveys/${surveyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'testActivate' }),
      });
      
      const data = await response.json();
      if (data.success) {
        fetchData();
      } else {
        setError(data.error);
      }
    } catch (_err) {
      setError('Failed to activate survey');
    }
  };
  
  // Wallet not connected
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl border border-gray-200 max-w-md">
          <div className="text-4xl mb-4">🔐</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Connect Wallet
          </h2>
          <p className="text-gray-600 mb-6">
            Connect your wallet to access survey analytics. Only the survey owner can view results.
          </p>
          <button
            onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  // Not owner - unauthorized
  if (!isOwner && survey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl border border-gray-200 max-w-md">
          <div className="text-4xl mb-4">🚫</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Unauthorized
          </h2>
          <p className="text-gray-600 mb-4">
            You do not own this survey. Only the survey creator can view analytics.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Connected: {address?.slice(0, 6)}...{address?.slice(-4)}
          </p>
          <Link
            href="/dashboard"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }
  
  if (!survey) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Survey not found'}</p>
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <Link
              href="/dashboard"
              className="text-gray-600 hover:text-gray-900 mb-4 inline-flex items-center"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 mt-2">
              {survey.title}
            </h1>
            {survey.description && (
              <p className="text-gray-600 mt-1">{survey.description}</p>
            )}
          </div>
          
          <div className="flex gap-2">
            {survey.status === SurveyStatus.DRAFT && (
              <>
                <button
                  onClick={handleSubmitForPayment}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Ready to Fund
                </button>
                {/* Test Mode: Skip funding and activate directly */}
                <button
                  onClick={handleTestActivate}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  title="For testing: Skip payment and activate survey"
                >
                  🧪 Test Activate
                </button>
              </>
            )}
            {survey.status === SurveyStatus.PENDING_PAYMENT && (
              <button
                onClick={handleTestActivate}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                title="For testing: Skip payment and activate survey"
              >
                🧪 Skip Payment & Activate
              </button>
            )}
            {survey.status === SurveyStatus.ACTIVE && (
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Close Survey
              </button>
            )}
          </div>
        </div>
        
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}
        
        {/* Pending Payment - Show Fund Pool */}
        {survey.status === SurveyStatus.PENDING_PAYMENT && (
          <div className="mb-8">
            <FundPool survey={survey} onFunded={handleFunded} />
          </div>
        )}
        
        {/* Stats */}
        {analytics && (
          <div className="space-y-8">
            <SurveyStats survey={survey} analytics={analytics} />
            
            {/* Participant Quality - Aggregate only per .cursorrules */}
            {analytics.participantQuality && (
              <div className="p-6 bg-white rounded-xl border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span>👥</span> Participant Quality
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-indigo-50 rounded-lg">
                    <p className="text-sm text-indigo-600 font-medium">Total Participants</p>
                    <p className="text-2xl font-bold text-indigo-900">
                      {analytics.participantQuality.totalParticipants}
                    </p>
                  </div>
                  
                  {analytics.participantQuality.eligibilityCriteria && (
                    <div className="p-4 bg-green-50 rounded-lg col-span-2">
                      <p className="text-sm text-green-600 font-medium mb-2">Eligibility Criteria Applied</p>
                      <ul className="text-sm text-green-700 space-y-1">
                        {/* Use explicit checks to avoid rendering 0 values */}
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
                            {analytics.participantQuality.eligibilityCriteria.mustBeChannelMember && (
                              <li className="ml-4">→ Must be channel member</li>
                            )}
                          </>
                        )}
                      </ul>
                    </div>
                  )}
                  
                  {!analytics.participantQuality.eligibilityCriteria && (
                    <div className="p-4 bg-gray-50 rounded-lg col-span-2">
                      <p className="text-sm text-gray-500">No eligibility criteria applied</p>
                      <p className="text-xs text-gray-400 mt-1">Open to all Farcaster users</p>
                    </div>
                  )}
                </div>
                
                {/* Phase 2 Notice */}
                <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-xs text-amber-700">
                    📊 <strong>Coming in Phase 2:</strong> AI-powered confidence scores, 
                    participant segmentation, and advanced analytics.
                  </p>
                </div>
              </div>
            )}
            
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Question Results
              </h2>
              <QuestionStats 
                survey={survey} 
                questionStats={analytics.questionStats} 
              />
            </div>
          </div>
        )}
        
        {/* Status info */}
        {survey.status === SurveyStatus.DRAFT && (
          <div className="mt-8 p-6 bg-yellow-50 border border-yellow-200 rounded-xl">
            <h3 className="font-medium text-yellow-800 mb-2">Draft Mode</h3>
            <p className="text-yellow-700 text-sm">
              This survey is not yet active. Click &quot;Ready to Fund&quot; when you&apos;re ready to fund the pool.
            </p>
          </div>
        )}
        
        {survey.status === SurveyStatus.CLOSED && (
          <div className="mt-8 p-6 bg-gray-100 border border-gray-200 rounded-xl">
            <h3 className="font-medium text-gray-800 mb-2">Survey Closed</h3>
            <p className="text-gray-600 text-sm">
              This survey is no longer accepting responses. 
              {survey.closedAt && ` Closed on ${new Date(survey.closedAt).toLocaleDateString()}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

