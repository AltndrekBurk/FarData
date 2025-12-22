'use client';

import { useState } from 'react';
import { Survey, Answer } from '~/lib/db/schema';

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
        <div 
          key={question.id}
          className="p-6 bg-white rounded-xl border border-gray-200"
        >
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            <span className="text-blue-600 mr-2">{index + 1}.</span>
            {question.text}
          </h3>
          
          <div className="space-y-3">
            {question.options.map(option => (
              <label
                key={option.id}
                className={`flex items-center p-4 rounded-lg border cursor-pointer transition-all ${
                  answers[question.id] === option.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name={question.id}
                  value={option.id}
                  checked={answers[question.id] === option.id}
                  onChange={() => handleOptionSelect(question.id, option.id)}
                  className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                />
                <span className="ml-3 text-gray-700">{option.text}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      
      <div className="flex items-center justify-between pt-4">
        <p className="text-sm text-gray-500">
          {Object.keys(answers).length} of {survey.questions.length} questions answered
        </p>
        
        <button
          type="submit"
          disabled={!allQuestionsAnswered || isSubmitting}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            allQuestionsAnswered && !isSubmitting
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-200 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isSubmitting ? 'Submitting...' : 'Submit & Connect Wallet'}
        </button>
      </div>
    </form>
  );
}

