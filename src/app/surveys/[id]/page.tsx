'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAccount, useConnect } from 'wagmi';
import { Survey, Answer } from '~/lib/db/schema';
import { SurveyForm } from '~/components/survey/SurveyForm';
import { coinbaseWallet } from 'wagmi/connectors';

/**
 * Survey detail and participation page.
 * 
 * Flow:
 * 1. User views survey questions
 * 2. User fills in answers
 * 3. User clicks submit -> wallet connect triggered
 * 4. Wallet address used for payout
 * 5. Anonymous response stored
 */
export default function SurveyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const surveyId = params.id as string;
  
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingAnswers, setPendingAnswers] = useState<Answer[] | null>(null);
  const [submitted, setSubmitted] = useState(false);
  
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
      } catch (_err) {
        setError('Failed to load survey');
      } finally {
        setLoading(false);
      }
    }
    
    fetchSurvey();
  }, [surveyId]);
  
  // Submit when wallet is connected
  useEffect(() => {
    if (pendingAnswers && isConnected && address) {
      submitResponse(pendingAnswers, address);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, address, pendingAnswers]);
  
  const handleFormSubmit = (answers: Answer[]) => {
    if (!isConnected) {
      // Store answers and trigger wallet connect
      setPendingAnswers(answers);
      connect({ connector: coinbaseWallet({ appName: 'OGevent Survey' }) });
    } else if (address) {
      submitResponse(answers, address);
    }
  };
  
  const submitResponse = async (answers: Answer[], payoutAddress: string) => {
    setIsSubmitting(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/surveys/${surveyId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          payoutAddress,
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSubmitted(true);
        setPendingAnswers(null);
      } else {
        setError(data.error);
      }
    } catch (_err) {
      setError('Failed to submit response');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (error && !survey) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => router.push('/surveys')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center p-8">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Response Submitted!
          </h1>
          <p className="text-gray-600 mb-6">
            Your reward of {rewardAmount} {survey.poolToken} will be sent to your wallet.
          </p>
          <button
            onClick={() => router.push('/surveys')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            Browse More Surveys
          </button>
        </div>
      </div>
    );
  }
  
  if (survey.status !== 'ACTIVE') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center p-8">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Survey Not Available
          </h1>
          <p className="text-gray-600 mb-6">
            This survey is currently {survey.status.toLowerCase()}.
          </p>
          <button
            onClick={() => router.push('/surveys')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/surveys')}
            className="text-gray-600 hover:text-gray-900 mb-4 inline-flex items-center"
          >
            ← Back to Surveys
          </button>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {survey.title}
          </h1>
          
          {survey.description && (
            <p className="text-gray-600">{survey.description}</p>
          )}
          
          <div className="mt-4 flex items-center gap-4 text-sm">
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full">
              Reward: {rewardAmount} {survey.poolToken}
            </span>
            <span className="text-gray-500">
              {survey.currentResponses} / {survey.targetResponses} responses
            </span>
          </div>
        </div>
        
        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}
        
        {/* Survey form */}
        <SurveyForm
          survey={survey}
          onSubmit={handleFormSubmit}
          isSubmitting={isSubmitting}
        />
        
        {/* Info */}
        <p className="mt-6 text-sm text-gray-500 text-center">
          Your responses are anonymous. We only collect your wallet address for reward payout.
        </p>
      </div>
    </div>
  );
}

