'use client';

import { Survey, SurveyStatus } from '~/lib/db/schema';
import { GlassCard } from '~/components/ui/GlassCard';
import { Users, Coins, HelpCircle, Target } from 'lucide-react';

interface SurveyCardProps {
  survey: Survey;
  /** If true, shows researcher view (no reward, shows status badge) */
  isResearcherView?: boolean;
}

/**
 * Quest preview card.
 * Shows quest metadata and rewards. Parent component should wrap with Link.
 */
export function SurveyCard({ survey, isResearcherView = false }: SurveyCardProps) {
  const statusConfig: Record<SurveyStatus, { bg: string; text: string; label: string }> = {
    [SurveyStatus.DRAFT]: {
      bg: 'bg-gray-500/20',
      text: 'text-gray-300',
      label: 'DRAFT'
    },
    [SurveyStatus.PENDING_PAYMENT]: {
      bg: 'bg-yellow-500/20',
      text: 'text-yellow-300',
      label: 'PENDING'
    },
    [SurveyStatus.ACTIVE]: {
      bg: 'bg-green-500/20',
      text: 'text-green-300',
      label: 'ACTIVE'
    },
    [SurveyStatus.CLOSED]: {
      bg: 'bg-red-500/20',
      text: 'text-red-300',
      label: 'CLOSED'
    },
  };

  const poolAmount = parseFloat(survey.poolAmount);
  const rewardPerResponse = poolAmount > 0
    ? (poolAmount / survey.targetResponses).toFixed(6)
    : '0';

  const status = statusConfig[survey.status];

  return (
    <GlassCard className="p-5 h-full group relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(112,0,255,0.15)]" hoverEffect={true}>
      {/* Background Gradient on Hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-semibold text-white line-clamp-2 flex-1 pr-2">
            {survey.title}
          </h3>
          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${status.bg} ${status.text} whitespace-nowrap`}>
            {status.label}
          </span>
        </div>

        {/* Description */}
        {survey.description && (
          <p className="text-gray-400 text-sm mb-4 line-clamp-2">
            {survey.description}
          </p>
        )}

        {/* Eligibility Badge - only for participant view */}
        {!isResearcherView && survey.eligibility && (
          <div className="mb-4 p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <p className="text-amber-300 text-xs font-medium flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              Requirements Apply
            </p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
              <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Questions</p>
              <p className="font-semibold text-white">{survey.questions.length}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-gray-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Responses</p>
              <p className="font-semibold text-white">
                {survey.currentResponses} / {survey.targetResponses}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
              <Coins className="w-3.5 h-3.5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Quest Pool</p>
              <p className="font-semibold text-white">
                {survey.poolAmount} {survey.poolToken}
              </p>
            </div>
          </div>

          {!isResearcherView && (
            <div className="flex items-center gap-2 mt-1 p-1 bg-primary/5 rounded-lg border border-primary/10">
              <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center shadow-[0_0_10px_rgba(0,240,255,0.2)]">
                <span className="text-sm">💰</span>
              </div>
              <div>
                <p className="text-[10px] text-primary/70 uppercase font-bold tracking-tight">Your Reward</p>
                <p className="font-bold text-primary text-sm">
                  {rewardPerResponse} {survey.poolToken}
                </p>
              </div>
            </div>
          )}

          {isResearcherView && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-secondary/10 flex items-center justify-center">
                <span className="text-sm">📊</span>
              </div>
              <div>
                <p className="text-xs text-gray-500">Completion</p>
                <p className="font-semibold text-secondary">
                  {Math.round((survey.currentResponses / survey.targetResponses) * 100)}%
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Eligibility Criteria Summary for Researcher */}
        {isResearcherView && survey.eligibility && (
          <div className="mt-4 pt-3 border-t border-white/5">
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Target className="w-3 h-3" /> Eligibility configured
            </p>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
