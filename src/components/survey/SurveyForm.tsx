'use client';

import { useState } from 'react';
import { Survey, Answer } from '~/lib/db/schema';
import { GlassCard } from '~/components/ui/GlassCard';

interface SurveyFormProps {
  survey: Survey;
  onSubmit: (answers: Answer[]) => void;
  isSubmitting: boolean;
}

/**
 * Survey question form.
 * Renders all questions and collects answers.
 */
export function SurveyForm({ survey, onSubmit, isSubmitting }: SurveyFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const handleOptionSelect = (questionId: string, optionId: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Convert to Answer array
    const answerArray: Answer[] = Object.entries(answers).map(
      ([questionId, selectedOptionId]) => ({
        questionId,
        selectedOptionId,
      })
    );

    onSubmit(answerArray);
  };

  const allQuestionsAnswered = survey.questions.every(
    q => answers[q.id] !== undefined
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-8 relative">
      {/* Sticky Progress Bar */}
      <div className="sticky top-4 z-20 mb-8">
        <div className="bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-xl">
          <div className="flex justify-between text-xs text-gray-400 mb-2 font-medium">
            <span>Quest Progress</span>
            <span className="text-white">{Math.round((Object.keys(answers).length / survey.questions.length) * 100)}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500 ease-out shadow-[0_0_10px_rgba(0,240,255,0.5)]"
              style={{ width: `${(Object.keys(answers).length / survey.questions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {survey.questions.map((question, index) => {
        const isAnswered = answers[question.id] !== undefined;
        return (
          <GlassCard
            key={question.id}
            className={`p-6 transition-all duration-500 border-white/10 relative overflow-visible group/card ${isAnswered ? 'bg-primary/5 border-primary/20' : 'hover:border-white/20'
              }`}
          >
            <h3 className="text-lg font-medium text-white mb-4 flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-sm flex items-center justify-center border border-primary/20">
                {index + 1}
              </span>
              {question.text}
            </h3>

            <div className="space-y-3">
              {question.options.map(option => (
                <label
                  key={option.id}
                  className={`flex items-center p-4 rounded-xl border cursor-pointer transition-all duration-300 group relative overflow-hidden ${answers[question.id] === option.id
                      ? 'border-primary bg-primary/10 shadow-[0_0_20px_rgba(0,240,255,0.15)] scale-[1.02]'
                      : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20 hover:scale-[1.01] active:scale-[0.98]'
                    }`}
                >
                  {/* Selection Glow Effect */}
                  {answers[question.id] === option.id && (
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-50 transition-opacity" />
                  )}

                  <div className={`relative flex items-center justify-center w-6 h-6 rounded-full border-2 transition-all duration-300 z-10 ${answers[question.id] === option.id
                      ? 'border-primary bg-primary shadow-lg scale-110'
                      : 'border-gray-500 group-hover:border-gray-300'
                    }`}>
                    <div className={`w-2.5 h-2.5 rounded-full bg-black transition-transform duration-300 ${answers[question.id] === option.id ? 'scale-100' : 'scale-0'
                      }`} />
                    <input
                      type="radio"
                      name={question.id}
                      value={option.id}
                      checked={answers[question.id] === option.id}
                      onChange={() => handleOptionSelect(question.id, option.id)}
                      className="absolute opacity-0 w-full h-full cursor-pointer"
                    />
                  </div>
                  <span className={`ml-4 font-medium transition-colors duration-300 z-10 ${answers[question.id] === option.id ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'
                    }`}>
                    {option.text}
                  </span>
                </label>
              ))}
            </div>
          </GlassCard>
        );
      })}

      <div className="flex items-center justify-between pt-4">
        <p className="text-sm text-gray-400">
          {Object.keys(answers).length} of {survey.questions.length} questions answered
        </p>

        <button
          type="submit"
          disabled={!allQuestionsAnswered || isSubmitting}
          className={`px-8 py-4 rounded-xl font-bold transition-all shadow-xl group relative overflow-hidden ${allQuestionsAnswered && !isSubmitting
            ? 'bg-gradient-to-r from-primary to-secondary text-white hover:shadow-primary/25 hover:scale-[1.02]'
            : 'bg-white/5 text-gray-500 cursor-not-allowed border border-white/5'
            }`}
        >
          <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
          {isSubmitting ? 'Verifying Answers...' : 'Complete Quest & Connect'}
        </button>
      </div>
    </form>
  );
}

