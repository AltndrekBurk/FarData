'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Survey, SurveyAnalytics, SurveyStatus } from '~/lib/db/schema';
import { SurveyStats } from '~/components/dashboard/SurveyStats';
import { QuestionStats } from '~/components/dashboard/QuestionStats';
import { FundPool } from '~/components/survey/FundPool';

/**
 * Survey analytics page.
 * Shows aggregated survey results for companies.
 */
export default function SurveyAnalyticsPage() {
  const params = useParams();
  const surveyId = params.id as string;
  
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [analytics, setAnalytics] = useState<SurveyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch survey and analytics in parallel
      const [surveyRes, analyticsRes] = await Promise.all([
        fetch(`/api/surveys/${surveyId}`),
        fetch(`/api/surveys/${surveyId}/analytics`),
      ]);
      
      const surveyData = await surveyRes.json();
      const analyticsData = await analyticsRes.json();
      
      if (surveyData.success) {
        setSurvey(surveyData.data);
      } else {
        setError(surveyData.error);
      }
      
      if (analyticsData.success) {
        setAnalytics(analyticsData.data);
      }
    } catch (_err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surveyId]);
  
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
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
              <button
                onClick={handleSubmitForPayment}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Ready to Fund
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

