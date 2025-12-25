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
    <form onSubmit={handleSubmit} className="space-y-8">
      {survey.questions.map((question, index) => (
        <GlassCard
          key={question.id}
          className="p-6 border-white/10 relative overflow-visible"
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
                className={`flex items-center p-4 rounded-xl border cursor-pointer transition-all group ${answers[question.id] === option.id
                  ? 'border-primary/50 bg-primary/10 shadow-[0_0_15px_rgba(0,240,255,0.1)]'
                  : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20'
                  }`}
              >
                <div className={`relative flex items-center justify-center w-5 h-5 rounded-full border transition-all ${answers[question.id] === option.id
                  ? 'border-primary bg-primary' // Checkbox checked state style could be improved
                  : 'border-gray-500 group-hover:border-gray-400'
                  }`}>
                  {answers[question.id] === option.id && (
                    <div className="w-2 h-2 rounded-full bg-black" />
                  )}
                  <input
                    type="radio"
                    name={question.id}
                    value={option.id}
                    checked={answers[question.id] === option.id}
                    onChange={() => handleOptionSelect(question.id, option.id)}
                    className="absolute opacity-0 w-full h-full cursor-pointer"
                  />
                </div>
                <span className={`ml-3 ${answers[question.id] === option.id ? 'text-white' : 'text-gray-400 group-hover:text-gray-300'}`}>
                  {option.text}
                </span>
              </label>
            ))}
          </div>
        </GlassCard>
      ))}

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

