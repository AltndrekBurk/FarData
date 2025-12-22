'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Survey } from '~/lib/db/schema';
import { SurveyCard } from '~/components/survey/SurveyCard';

/**
 * Survey listing page.
 * Shows all active surveys for participants.
 */
export default function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchSurveys() {
      try {
        const response = await fetch('/api/surveys?status=ACTIVE');
        const data = await response.json();
        
        if (data.success) {
          setSurveys(data.data);
        } else {
          setError(data.error);
        }
      } catch (_err) {
        setError('Failed to load surveys');
      } finally {
        setLoading(false);
      }
    }
    
    fetchSurveys();
  }, []);
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Active Surveys</h1>
            <p className="text-gray-600 mt-1">Complete surveys and earn rewards</p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 text-gray-600 hover:text-gray-900"
          >
            Back to Home
          </Link>
        </div>
        
        {surveys.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📋</div>
            <h2 className="text-xl font-medium text-gray-900 mb-2">
              No Active Surveys
            </h2>
            <p className="text-gray-600">
              Check back later for new surveys
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {surveys.map(survey => (
              <SurveyCard key={survey.id} survey={survey} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

