'use client';

import { Survey, QuestionAnalytics } from '~/lib/db/schema';
import { GlassCard } from '~/components/ui/GlassCard';
import { PieChart, TrendingUp, Sparkles, Brain, Lock } from 'lucide-react';

interface QuestionStatsProps {
  survey: Survey;
  questionStats: QuestionAnalytics[];
}

/**
 * Question-level statistics component.
 * Shows answer distribution for each question with visual bars.
 */
export function QuestionStats({ survey, questionStats }: QuestionStatsProps) {
  // Color palette for options
  const colors = [
    'from-primary to-cyan-400',
    'from-secondary to-pink-400',
    'from-green-400 to-emerald-500',
    'from-orange-400 to-amber-500',
    'from-blue-400 to-indigo-500',
  ];

  return (
    <div className="space-y-6">
      {questionStats.map((stat, index) => {
        const question = survey.questions.find(q => q.id === stat.questionId);
        if (!question) return null;
        
        const totalResponses = Object.values(stat.optionDistribution).reduce(
          (sum, count) => sum + count, 
          0
        );
        
        // Find top answer
        const topOption = Object.entries(stat.optionDistribution)
          .sort(([, a], [, b]) => b - a)[0];
        const topOptionText = question.options.find(o => o.id === topOption?.[0])?.text;
        
        return (
          <GlassCard 
            key={stat.questionId}
            className="p-6"
          >
            {/* Question Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-primary bg-primary/20 px-2 py-0.5 rounded-full">
                    Q{index + 1}
                  </span>
                  <span className="text-xs text-gray-500">
                    {totalResponses} response{totalResponses !== 1 ? 's' : ''}
                  </span>
                </div>
                <h3 className="font-medium text-white text-lg">
                  {stat.questionText}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                <PieChart className="w-5 h-5 text-gray-400" />
              </div>
            </div>
            
            {/* Options Distribution */}
            <div className="space-y-3">
              {question.options.map((option, optIndex) => {
                const count = stat.optionDistribution[option.id] || 0;
                const percentage = totalResponses > 0 
                  ? Math.round((count / totalResponses) * 100) 
                  : 0;
                const isTop = option.id === topOption?.[0] && count > 0;
                const colorClass = colors[optIndex % colors.length];
                
                return (
                  <div key={option.id} className="group">
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className={`${isTop ? 'text-white font-medium' : 'text-gray-400'} flex items-center gap-2`}>
                        {isTop && <TrendingUp className="w-3 h-3 text-green-400" />}
                        {option.text}
                      </span>
                      <span className={`font-mono ${isTop ? 'text-primary' : 'text-gray-500'}`}>
                        {count} <span className="text-gray-600">({percentage}%)</span>
                      </span>
                    </div>
                    <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full bg-gradient-to-r ${colorClass} rounded-full transition-all duration-500 ease-out`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Top Answer Summary */}
            {totalResponses > 0 && topOptionText && (
              <div className="mt-4 pt-4 border-t border-white/5">
                <p className="text-xs text-gray-500">
                  <span className="text-green-400">▲ Top Answer:</span>{' '}
                  <span className="text-gray-300">{topOptionText}</span>{' '}
                  ({Math.round((topOption[1] / totalResponses) * 100)}%)
                </p>
              </div>
            )}
          </GlassCard>
        );
      })}

      {/* Phase 2 Features Preview */}
      <GlassCard className="p-6 border-dashed border-secondary/30">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-secondary" />
          </div>
          <div>
            <h3 className="font-bold text-white">Advanced Analytics</h3>
            <span className="text-xs bg-secondary/20 text-secondary px-2 py-0.5 rounded-full">
              Phase 2
            </span>
          </div>
        </div>
        
        <div className="grid gap-3">
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5">
            <Brain className="w-5 h-5 text-gray-500" />
            <div className="flex-1">
              <p className="text-sm text-gray-300">AI Segmentation</p>
              <p className="text-xs text-gray-500">Automatic audience clustering</p>
            </div>
            <Lock className="w-4 h-4 text-gray-600" />
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5">
            <TrendingUp className="w-5 h-5 text-gray-500" />
            <div className="flex-1">
              <p className="text-sm text-gray-300">Confidence Scores</p>
              <p className="text-xs text-gray-500">Participant quality metrics</p>
            </div>
            <Lock className="w-4 h-4 text-gray-600" />
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5">
            <PieChart className="w-5 h-5 text-gray-500" />
            <div className="flex-1">
              <p className="text-sm text-gray-300">Cross-Question Analysis</p>
              <p className="text-xs text-gray-500">Correlation insights</p>
            </div>
            <Lock className="w-4 h-4 text-gray-600" />
          </div>
        </div>
        
        <p className="mt-4 text-xs text-gray-500 text-center">
          Coming soon — Privacy-preserving AI insights
        </p>
      </GlassCard>
    </div>
  );
}
