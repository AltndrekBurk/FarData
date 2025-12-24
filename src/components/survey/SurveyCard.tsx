'use client';

import Link from 'next/link';
import { Survey, SurveyStatus } from '~/lib/db/schema';

interface SurveyCardProps {
  survey: Survey;
}

/**
 * Study preview card.
 * Shows study metadata and links to detail page.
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
      className="block p-6 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 hover:border-purple-400 hover:bg-white/15 transition-all group"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-white line-clamp-2 group-hover:text-purple-200 transition-colors">
          {survey.title}
        </h3>
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[survey.status]}`}>
          {survey.status}
        </span>
      </div>
      
      {survey.description && (
        <p className="text-purple-200 text-sm mb-4 line-clamp-2">
          {survey.description}
        </p>
      )}
      
      {/* Eligibility Badge */}
      {survey.eligibility && (
        <div className="mb-4 p-2 bg-amber-500/20 rounded-lg border border-amber-500/30">
          <p className="text-amber-200 text-xs font-medium flex items-center gap-1">
            <span>🎯</span> Requirements Apply
          </p>
        </div>
      )}
      
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-purple-300">Questions</span>
          <p className="font-medium text-white">{survey.questions.length}</p>
        </div>
        <div>
          <span className="text-purple-300">Responses</span>
          <p className="font-medium text-white">
            {survey.currentResponses} / {survey.targetResponses}
          </p>
        </div>
        <div>
          <span className="text-purple-300">Pool</span>
          <p className="font-medium text-white">
            {survey.poolAmount} {survey.poolToken}
          </p>
        </div>
        <div>
          <span className="text-purple-300">Reward</span>
          <p className="font-medium text-emerald-400">
            💰 {rewardPerResponse} {survey.poolToken}
          </p>
        </div>
      </div>
    </Link>
  );
}

