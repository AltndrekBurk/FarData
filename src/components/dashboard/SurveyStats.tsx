'use client';

import { Survey, SurveyAnalytics } from '~/lib/db/schema';
import { Users, TrendingUp, Coins, Clock } from 'lucide-react';
import { GlassCard } from '~/components/ui/GlassCard';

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
  const poolAmount = parseFloat(survey.poolAmount);
  const rewardPerResponse = poolAmount > 0 
    ? (poolAmount / survey.targetResponses).toFixed(6)
    : '0';
  const totalPaid = (parseFloat(rewardPerResponse) * analytics.responseCount).toFixed(6);
  const remaining = (poolAmount - parseFloat(totalPaid)).toFixed(6);
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* Response Count */}
      <GlassCard className="p-4" hoverEffect={false}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Users className="w-4 h-4 text-primary" />
          </div>
          <p className="text-sm text-gray-400">Responses</p>
        </div>
        <p className="text-2xl font-bold text-white">
          {analytics.responseCount}
          <span className="text-sm font-normal text-gray-500 ml-1">
            /{survey.targetResponses}
          </span>
        </p>
      </GlassCard>
      
      {/* Completion Rate */}
      <GlassCard className="p-4" hoverEffect={false}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-green-400" />
          </div>
          <p className="text-sm text-gray-400">Completion</p>
        </div>
        <p className="text-2xl font-bold text-white">
          {completionPercent}%
        </p>
        <div className="mt-2 h-2 bg-white/5 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-green-500 to-primary rounded-full transition-all"
            style={{ width: `${Math.min(completionPercent, 100)}%` }}
          />
        </div>
      </GlassCard>
      
      {/* Pool Status */}
      <GlassCard className="p-4" hoverEffect={false}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-secondary/20 flex items-center justify-center">
            <Coins className="w-4 h-4 text-secondary" />
          </div>
          <p className="text-sm text-gray-400">Total Pool</p>
        </div>
        <p className="text-2xl font-bold text-white">
          {survey.poolAmount}
          <span className="text-sm font-normal text-gray-500 ml-1">{survey.poolToken}</span>
        </p>
      </GlassCard>
      
      {/* Remaining */}
      <GlassCard className="p-4" hoverEffect={false}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
            <Clock className="w-4 h-4 text-accent" />
          </div>
          <p className="text-sm text-gray-400">Remaining</p>
        </div>
        <p className="text-2xl font-bold text-primary">
          {remaining}
          <span className="text-sm font-normal text-gray-500 ml-1">{survey.poolToken}</span>
        </p>
      </GlassCard>
    </div>
  );
}
