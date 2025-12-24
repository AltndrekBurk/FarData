'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAccount, useConnect } from 'wagmi';
import { useSignIn } from '@farcaster/auth-kit';
import { Survey, Answer } from '~/lib/db/schema';
import { SurveyForm } from '~/components/survey/SurveyForm';
import { coinbaseWallet } from 'wagmi/connectors';

// 🧪 TEST MODE: Skip SIWF authentication
const TEST_MODE = true; // ⚠️ Set to false for production

/**
 * Survey detail and participation page.
 * 
 * Per docs/llms-full.txt (Deferred Authentication):
 * - Let users explore and reach first value before prompting to connect
 * - Gate only when action requires identity
 * 
 * Per .cursorrules (Payment Flow):
 * 1. User submits survey
 * 2. Verify wallet signature (RAM)
 * 3. Check eligibility via FID (RAM)
 * 4. Execute payment to wallet
 * 5. DELETE wallet + FID from RAM
 * 6. Store ONLY: surveyId, answers, timestamp, txHash
 */
export default function SurveyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const surveyId = params.id as string;
  
  // Wallet connection
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  // SIWF authentication
  const {
    signIn,
    isSuccess: siwfSuccess,
    data: siwfData,
    isPolling,
    url: siwfUrl,
  } = useSignIn({
    onSuccess: ({ fid }) => console.log('SIWF success, FID:', fid),
    onError: (error) => console.error('SIWF error:', error),
  });
  
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingAnswers, setPendingAnswers] = useState<Answer[] | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [authStep, setAuthStep] = useState<'none' | 'wallet' | 'siwf' | 'submitting'>('none');
  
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
        setError('Failed to load survey');
      } finally {
        setLoading(false);
      }
    }
    
    fetchSurvey();
  }, [surveyId]);
  
  // Handle form submission - triggers auth flow
  const handleFormSubmit = useCallback((answers: Answer[]) => {
    setPendingAnswers(answers);
    setError(null);
    
    if (!isConnected) {
      // Step 1: Connect wallet
      setAuthStep('wallet');
      connect({ connector: coinbaseWallet({ appName: 'FarData Survey' }) });
    } else if (TEST_MODE) {
      // 🧪 TEST MODE: Skip SIWF, submit directly with wallet only
      setAuthStep('submitting');
      submitResponse(answers, address!, {}); // Empty SIWF data
    } else if (!siwfSuccess) {
      // Step 2: Sign In With Farcaster (PRODUCTION only)
      setAuthStep('siwf');
      signIn();
    } else if (address && siwfData) {
      // Step 3: Submit
      setAuthStep('submitting');
      submitResponse(answers, address, siwfData);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, siwfSuccess, address, siwfData, connect, signIn]);
  
  // Continue flow when wallet connects
  useEffect(() => {
    if (pendingAnswers && authStep === 'wallet' && isConnected && address) {
      if (TEST_MODE) {
        // 🧪 TEST MODE: Skip SIWF, submit directly
        setAuthStep('submitting');
        submitResponse(pendingAnswers, address, {});
      } else {
        setAuthStep('siwf');
        signIn();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, authStep, pendingAnswers, signIn, address]);
  
  // Continue flow when SIWF completes
  useEffect(() => {
    if (pendingAnswers && authStep === 'siwf' && siwfSuccess && address && siwfData) {
      setAuthStep('submitting');
      submitResponse(pendingAnswers, address, siwfData);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siwfSuccess, siwfData, authStep]);
  
  const submitResponse = async (
    answers: Answer[], 
    payoutAddress: string,
    siwf: { message?: string; signature?: string; nonce?: string }
  ) => {
    // 🧪 TEST MODE: SIWF is optional
    if (!TEST_MODE && (!siwf.message || !siwf.signature || !siwf.nonce)) {
      setError('SIWF authentication incomplete');
      setAuthStep('none');
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/surveys/${surveyId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          payoutAddress,
          // SIWF fields - empty in TEST_MODE
          siwfMessage: siwf.message || undefined,
          siwfSignature: siwf.signature || undefined,
          siwfNonce: siwf.nonce || undefined,
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSubmitted(true);
        setPendingAnswers(null);
        setAuthStep('none');
      } else {
        setError(data.error);
        setAuthStep('none');
      }
    } catch {
      setError('Failed to submit response');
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
            Back to Surveys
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
            Browse More Surveys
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
            Survey Not Available
          </h1>
          <p className="text-gray-600 mb-6">
            This survey is currently {survey.status.toLowerCase()}.
          </p>
          <button
            onClick={() => router.push('/surveys')}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium"
          >
            Browse Active Surveys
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
            ← Back to Surveys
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
              {survey.eligibility && (
                <span className="px-4 py-2 bg-amber-100 text-amber-700 rounded-full text-sm">
                  ✓ Eligibility Required
                </span>
              )}
            </div>
            
            {/* Eligibility Info */}
            {survey.eligibility && (
              <div className="mt-4 p-4 bg-amber-100/50 rounded-xl">
                <h3 className="font-medium text-gray-900 mb-2">Requirements:</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  {survey.eligibility.minFollowers && (
                    <li>• Minimum {survey.eligibility.minFollowers} followers</li>
                  )}
                  {survey.eligibility.minAccountAgeDays && (
                    <li>• Account at least {survey.eligibility.minAccountAgeDays} days old</li>
                  )}
                  {survey.eligibility.minCastCount && (
                    <li>• Minimum {survey.eligibility.minCastCount} casts</li>
                  )}
                </ul>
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
              {authStep === 'siwf' && (
                <div>
                  <p>Sign In With Farcaster...</p>
                  {siwfUrl && isPolling && (
                    <p className="text-sm text-indigo-200 mt-1">
                      Scan the QR code in Warpcast to verify your identity
                    </p>
                  )}
                </div>
              )}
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
            Your Farcaster identity is verified for eligibility only. 
            After verification, your FID is immediately deleted. 
            Only your anonymous answers and transaction hash are stored.
          </p>
        </div>
      </div>
    </div>
  );
}
