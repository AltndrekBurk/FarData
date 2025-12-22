'use client';

import Link from 'next/link';
import { Survey, SurveyStatus } from '~/lib/db/schema';

interface SurveyCardProps {
  survey: Survey;
}

/**
 * Survey preview card.
 * Shows survey metadata and links to detail page.
 */
export function SurveyCard({ survey }: SurveyCardProps) {
  const statusColors: Record<SurveyStatus, string> = {
    [SurveyStatus.DRAFT]: 'bg-gray-100 text-gray-700',
    [SurveyStatus.PENDING_PAYMENT]: 'bg-yellow-100 text-yellow-700',
    [SurveyStatus.ACTIVE]: 'bg-green-100 text-green-700',
    [SurveyStatus.CLOSED]: 'bg-red-100 text-red-700',
  };
  
  const rewardPerResponse = (
    parseFloat(survey.poolAmount) / survey.targetResponses
  ).toFixed(6);
  
  return (
    <Link 
      href={`/surveys/${survey.id}`}
      className="block p-6 bg-white rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-lg transition-all"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
          {survey.title}
        </h3>
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[survey.status]}`}>
          {survey.status}
        </span>
      </div>
      
      {survey.description && (
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {survey.description}
        </p>
      )}
      
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-gray-500">Questions</span>
          <p className="font-medium text-gray-900">{survey.questions.length}</p>
        </div>
        <div>
          <span className="text-gray-500">Responses</span>
          <p className="font-medium text-gray-900">
            {survey.currentResponses} / {survey.targetResponses}
          </p>
        </div>
        <div>
          <span className="text-gray-500">Pool</span>
          <p className="font-medium text-gray-900">
            {survey.poolAmount} {survey.poolToken}
          </p>
        </div>
        <div>
          <span className="text-gray-500">Reward</span>
          <p className="font-medium text-green-600">
            {rewardPerResponse} {survey.poolToken}
          </p>
        </div>
      </div>
    </Link>
  );
}

