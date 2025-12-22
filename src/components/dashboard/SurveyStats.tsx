'use client';

import { Survey, SurveyAnalytics } from '~/lib/db/schema';

interface SurveyStatsProps {
  survey: Survey;
  analytics: SurveyAnalytics;
}

/**
 * Survey-level statistics component.
 * Shows response count, completion rate, and pool status.
 */
export function SurveyStats({ survey, analytics }: SurveyStatsProps) {
  const completionPercent = Math.round(analytics.completionRate * 100);
  const rewardPerResponse = (
    parseFloat(survey.poolAmount) / survey.targetResponses
  ).toFixed(6);
  const totalPaid = (
    parseFloat(rewardPerResponse) * analytics.responseCount
  ).toFixed(6);
  const remaining = (
    parseFloat(survey.poolAmount) - parseFloat(totalPaid)
  ).toFixed(6);
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* Response Count */}
      <div className="p-4 bg-white rounded-xl border border-gray-200">
        <p className="text-sm text-gray-500">Responses</p>
        <p className="text-2xl font-bold text-gray-900">
          {analytics.responseCount}
          <span className="text-sm font-normal text-gray-500">
            /{survey.targetResponses}
          </span>
        </p>
      </div>
      
      {/* Completion Rate */}
      <div className="p-4 bg-white rounded-xl border border-gray-200">
        <p className="text-sm text-gray-500">Completion</p>
        <p className="text-2xl font-bold text-gray-900">
          {completionPercent}%
        </p>
        <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-600 rounded-full transition-all"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>
      
      {/* Pool Status */}
      <div className="p-4 bg-white rounded-xl border border-gray-200">
        <p className="text-sm text-gray-500">Total Pool</p>
        <p className="text-2xl font-bold text-gray-900">
          {survey.poolAmount} {survey.poolToken}
        </p>
      </div>
      
      {/* Remaining */}
      <div className="p-4 bg-white rounded-xl border border-gray-200">
        <p className="text-sm text-gray-500">Remaining</p>
        <p className="text-2xl font-bold text-green-600">
          {remaining} {survey.poolToken}
        </p>
      </div>
    </div>
  );
}

