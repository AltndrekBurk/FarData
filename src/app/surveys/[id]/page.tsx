'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAccount, useConnect } from 'wagmi';
import { Survey, Answer } from '~/lib/db/schema';
import { SurveyForm } from '~/components/survey/SurveyForm';
import { coinbaseWallet } from 'wagmi/connectors';
import { useMiniAppContext } from '~/components/MiniAppReady';

/**
 * Study detail and participation page.
 * 
 * Per docs/llms-full.txt:
 * - Use client context for personalization/analytics
 * - Mini App context provides FID without extra auth steps
 * - Defer authentication until value is shown
 */
export default function SurveyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const surveyId = params.id as string;
  
  // Wallet connection
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  // Mini App context - per docs/llms-full.txt: "Use client context"
  const { context, isInMiniApp } = useMiniAppContext();
  const miniAppFid = context?.user?.fid;
  
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingAnswers, setPendingAnswers] = useState<Answer[] | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [authStep, setAuthStep] = useState<'none' | 'wallet' | 'submitting'>('none');
  
  // Fetch survey details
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
        setError('Failed to load study');
      } finally {
        setLoading(false);
      }
    }
    
    fetchSurvey();
  }, [surveyId]);
  
  // Handle form submission
  const handleFormSubmit = useCallback((answers: Answer[]) => {
    setPendingAnswers(answers);
    setError(null);
    
    if (!isConnected) {
      // Step 1: Connect wallet
      setAuthStep('wallet');
      connect({ connector: coinbaseWallet({ appName: 'FarData' }) });
    } else if (address) {
      // Step 2: Submit (FID from Mini App context if available)
      setAuthStep('submitting');
      submitResponse(answers, address);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, address, connect]);
  
  // Continue flow when wallet connects
  useEffect(() => {
    if (pendingAnswers && authStep === 'wallet' && isConnected && address) {
      setAuthStep('submitting');
      submitResponse(pendingAnswers, address);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, authStep, pendingAnswers, address]);
  
  // Submit response to API
  const submitResponse = async (
    answers: Answer[], 
    payoutAddress: string
  ) => {
    setIsSubmitting(true);
    
    try {
      const response = await fetch(`/api/surveys/${surveyId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          payoutAddress,
          // Pass FID from Mini App context (per docs/llms-full.txt)
          fid: miniAppFid || null,
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSubmitted(true);
        setPendingAnswers(null);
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
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }
  
  if (error && !survey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900">
        <div className="text-center bg-white/10 p-8 rounded-2xl backdrop-blur-sm">
          <p className="text-red-300 mb-4">{error}</p>
          <button 
            onClick={() => router.push('/surveys')}
            className="px-4 py-2 bg-white text-indigo-900 rounded-lg font-medium"
          >
            Back to Studies
          </button>
        </div>
      </div>
    );
  }
  
  if (!survey) {
    return null;
  }
  
  if (submitted) {
    const rewardAmount = (
      parseFloat(survey.poolAmount) / survey.targetResponses
    ).toFixed(6);
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="max-w-md mx-auto text-center bg-amber-50 p-8 rounded-3xl border-4 border-amber-100">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 font-serif">
            Response Submitted!
          </h1>
          <p className="text-gray-600 mb-6">
            Your reward of <span className="font-bold text-indigo-600">{rewardAmount} {survey.poolToken}</span> will be sent to your wallet.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            🔒 Your identity has been verified and deleted. Only your anonymous answers are stored.
          </p>
          <button
            onClick={() => router.push('/surveys')}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
          >
            Explore More Studies
          </button>
        </div>
      </div>
    );
  }
  
  if (survey.status !== 'ACTIVE') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="max-w-md mx-auto text-center bg-amber-50 p-8 rounded-3xl border-4 border-amber-100">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 font-serif">
            Study Not Available
          </h1>
          <p className="text-gray-600 mb-6">
            This study is currently {survey.status.toLowerCase()}.
          </p>
          <button
            onClick={() => router.push('/surveys')}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium"
          >
            Explore Active Studies
          </button>
        </div>
      </div>
    );
  }
  
  const rewardAmount = (
    parseFloat(survey.poolAmount) / survey.targetResponses
  ).toFixed(6);
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/surveys')}
            className="text-indigo-200 hover:text-white mb-4 inline-flex items-center"
          >
            ← Back to Studies
          </button>
          
          <div className="bg-amber-50 rounded-3xl border-4 border-amber-100 p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2 font-serif">
              {survey.title}
            </h1>
            
            {survey.description && (
              <p className="text-gray-600">{survey.description}</p>
            )}
            
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-full text-sm font-medium">
                💰 {rewardAmount} {survey.poolToken}
              </span>
              <span className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                📊 {survey.currentResponses} / {survey.targetResponses}
              </span>
              {isInMiniApp && miniAppFid && (
                <span className="px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm">
                  ✓ FID: {miniAppFid}
                </span>
              )}
            </div>
            
            {/* Eligibility Info */}
            {survey.eligibility && (
              <div className="mt-4 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 rounded-xl border border-amber-500/20">
                <h3 className="font-medium text-amber-800 mb-3 flex items-center gap-2">
                  <span>🎯</span> Participation Requirements
                </h3>
                <ul className="text-sm text-amber-700 space-y-2">
                  {survey.eligibility.minFollowers !== undefined && survey.eligibility.minFollowers > 0 && (
                    <li className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-200 flex items-center justify-center text-xs">👥</span>
                      Minimum {survey.eligibility.minFollowers} followers
                    </li>
                  )}
                  {survey.eligibility.minAccountAgeDays !== undefined && survey.eligibility.minAccountAgeDays > 0 && (
                    <li className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-200 flex items-center justify-center text-xs">📅</span>
                      Account at least {survey.eligibility.minAccountAgeDays} days old
                    </li>
                  )}
                  {survey.eligibility.minCastCount !== undefined && survey.eligibility.minCastCount > 0 && (
                    <li className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-200 flex items-center justify-center text-xs">📝</span>
                      Minimum {survey.eligibility.minCastCount} casts
                    </li>
                  )}
                  {survey.eligibility.channelId && (
                    <>
                      <li className="flex items-center gap-2 pt-2 border-t border-amber-300/30">
                        <span className="w-5 h-5 rounded-full bg-purple-200 flex items-center justify-center text-xs">📢</span>
                        <span className="text-purple-700">Active in /{survey.eligibility.channelId} channel</span>
                      </li>
                      {survey.eligibility.minChannelCasts !== undefined && survey.eligibility.minChannelCasts > 0 && (
                        <li className="flex items-center gap-2 ml-7">
                          <span className="text-purple-600">→ Min {survey.eligibility.minChannelCasts} casts in channel</span>
                        </li>
                      )}
                      {survey.eligibility.mustBeChannelMember && (
                        <li className="flex items-center gap-2 ml-7">
                          <span className="text-purple-600">→ Must be channel member</span>
                        </li>
                      )}
                    </>
                  )}
                </ul>
                <p className="mt-3 text-xs text-amber-600 bg-amber-100/50 px-2 py-1 rounded">
                  💡 Eligibility is verified via Farcaster. Your identity is deleted after check.
                </p>
              </div>
            )}
          </div>
        </div>
        
        {/* Auth Step Indicator */}
        {authStep !== 'none' && (
          <div className="mb-6 p-4 bg-white/10 backdrop-blur-sm rounded-xl text-white">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              {authStep === 'wallet' && 'Connecting wallet...'}
              {authStep === 'submitting' && 'Submitting response...'}
            </div>
          </div>
        )}
        
        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-400 rounded-xl text-red-200">
            {error}
          </div>
        )}
        
        {/* Survey form */}
        <div className="bg-amber-50 rounded-3xl border-4 border-amber-100 p-6">
          <SurveyForm
            survey={survey}
            onSubmit={handleFormSubmit}
            isSubmitting={isSubmitting || authStep !== 'none'}
          />
        </div>
        
        {/* Privacy Info */}
        <div className="mt-6 p-4 bg-white/10 backdrop-blur-sm rounded-xl">
          <h3 className="font-medium text-white mb-2">🔒 Privacy First</h3>
          <p className="text-sm text-indigo-200">
            {isInMiniApp 
              ? 'Your Farcaster identity is used for eligibility check only and immediately deleted. Only anonymous answers are stored.'
              : 'Connect your wallet to participate. Your identity is verified and immediately deleted after submission.'}
          </p>
        </div>
      </div>
    </div>
  );
}
