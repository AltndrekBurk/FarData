'use client';

import { Survey, QuestionAnalytics } from '~/lib/db/schema';

interface QuestionStatsProps {
  survey: Survey;
  questionStats: QuestionAnalytics[];
}

/**
 * Question-level statistics component.
 * Shows answer distribution for each question.
 */
export function QuestionStats({ survey, questionStats }: QuestionStatsProps) {
  return (
    <div className="space-y-6">
      {questionStats.map((stat, index) => {
        const question = survey.questions.find(q => q.id === stat.questionId);
        if (!question) return null;
        
        const totalResponses = Object.values(stat.optionDistribution).reduce(
          (sum, count) => sum + count, 
          0
        );
        
        return (
          <div 
            key={stat.questionId}
            className="p-6 bg-white rounded-xl border border-gray-200"
          >
            <h3 className="font-medium text-gray-900 mb-4">
              <span className="text-blue-600 mr-2">{index + 1}.</span>
              {stat.questionText}
            </h3>
            
            <div className="space-y-3">
              {question.options.map(option => {
                const count = stat.optionDistribution[option.id] || 0;
                const percentage = totalResponses > 0 
                  ? Math.round((count / totalResponses) * 100) 
                  : 0;
                
                return (
                  <div key={option.id}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700">{option.text}</span>
                      <span className="text-gray-500">
                        {count} ({percentage}%)
                      </span>
                    </div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

