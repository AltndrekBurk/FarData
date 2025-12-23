'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';

interface QuestionForm {
  id: string;
  text: string;
  options: Array<{ id: string; text: string }>;
}

/**
 * Create survey page.
 * Allows companies to create new surveys with questions.
 * Requires wallet connection for ownership verification.
 */
export default function CreateSurveyPage() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [poolAmount, setPoolAmount] = useState('0.01');
  const [targetResponses, setTargetResponses] = useState(10);
  const [questions, setQuestions] = useState<QuestionForm[]>([
    { id: uuidv4(), text: '', options: [{ id: uuidv4(), text: '' }, { id: uuidv4(), text: '' }] }
  ]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const addQuestion = () => {
    setQuestions([
      ...questions,
      { id: uuidv4(), text: '', options: [{ id: uuidv4(), text: '' }, { id: uuidv4(), text: '' }] }
    ]);
  };
  
  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };
  
  const updateQuestionText = (index: number, text: string) => {
    const updated = [...questions];
    updated[index].text = text;
    setQuestions(updated);
  };
  
  const addOption = (questionIndex: number) => {
    const updated = [...questions];
    updated[questionIndex].options.push({ id: uuidv4(), text: '' });
    setQuestions(updated);
  };
  
  const removeOption = (questionIndex: number, optionIndex: number) => {
    if (questions[questionIndex].options.length <= 2) return;
    const updated = [...questions];
    updated[questionIndex].options = updated[questionIndex].options.filter((_, i) => i !== optionIndex);
    setQuestions(updated);
  };
  
  const updateOptionText = (questionIndex: number, optionIndex: number, text: string) => {
    const updated = [...questions];
    updated[questionIndex].options[optionIndex].text = text;
    setQuestions(updated);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Require wallet connection
    if (!isConnected || !address) {
      connect({ connector: coinbaseWallet({ appName: 'OGevent Survey' }) });
      setError('Please connect your wallet first');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Validate
      if (!title.trim()) {
        throw new Error('Title is required');
      }
      
      if (questions.some(q => !q.text.trim())) {
        throw new Error('All questions must have text');
      }
      
      if (questions.some(q => q.options.some(o => !o.text.trim()))) {
        throw new Error('All options must have text');
      }
      
      const response = await fetch('/api/surveys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          poolAmount,
          poolToken: 'ETH',
          targetResponses,
          ownerAddress: address, // Owner wallet for access control
          questions: questions.map(q => ({
            id: q.id,
            text: q.text.trim(),
            options: q.options.map(o => ({
              id: o.id,
              text: o.text.trim(),
            })),
          })),
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        router.push(`/dashboard/${data.data.id}`);
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create survey');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const rewardPerResponse = (parseFloat(poolAmount) / targetResponses).toFixed(6);
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link
          href="/dashboard"
          className="text-gray-600 hover:text-gray-900 mb-4 inline-flex items-center"
        >
          ← Back to Dashboard
        </Link>
        
        <h1 className="text-2xl font-bold text-gray-900 mt-4 mb-8">
          Create Survey
        </h1>
        
        {/* Wallet Connection Status */}
        <div className="mb-6 p-4 bg-white border border-gray-200 rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Wallet Connection</h3>
              <p className="text-sm text-gray-500">
                {isConnected 
                  ? `Connected: ${address?.slice(0, 6)}...${address?.slice(-4)}`
                  : 'Connect wallet to create surveys'}
              </p>
            </div>
            {!isConnected ? (
              <button
                type="button"
                onClick={() => connect({ connector: coinbaseWallet({ appName: 'OGevent Survey' }) })}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Connect Wallet
              </button>
            ) : (
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                ✓ Connected
              </span>
            )}
          </div>
        </div>
        
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Info */}
          <div className="p-6 bg-white rounded-xl border border-gray-200 space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Basic Information</h2>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter survey title"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe your survey (optional)"
                rows={3}
              />
            </div>
          </div>
          
          {/* Rewards */}
          <div className="p-6 bg-white rounded-xl border border-gray-200 space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Rewards</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pool Amount (ETH)
                </label>
                <input
                  type="number"
                  value={poolAmount}
                  onChange={(e) => setPoolAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0.001"
                  step="0.001"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Target Responses
                </label>
                <input
                  type="number"
                  value={targetResponses}
                  onChange={(e) => setTargetResponses(parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                  max="10000"
                  required
                />
              </div>
            </div>
            
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700">
                Reward per response: <strong>{rewardPerResponse} ETH</strong>
              </p>
            </div>
          </div>
          
          {/* Questions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Questions</h2>
              <button
                type="button"
                onClick={addQuestion}
                className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                + Add Question
              </button>
            </div>
            
            {questions.map((question, qIndex) => (
              <div 
                key={question.id}
                className="p-6 bg-white rounded-xl border border-gray-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-blue-600">
                    Question {qIndex + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIndex)}
                      className="text-sm text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                
                <div className="mb-4">
                  <input
                    type="text"
                    value={question.text}
                    onChange={(e) => updateQuestionText(qIndex, e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter question text"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Options
                  </label>
                  
                  {question.options.map((option, oIndex) => (
                    <div key={option.id} className="flex gap-2">
                      <input
                        type="text"
                        value={option.text}
                        onChange={(e) => updateOptionText(qIndex, oIndex, e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder={`Option ${oIndex + 1}`}
                        required
                      />
                      {question.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(qIndex, oIndex)}
                          className="px-3 py-2 text-red-600 hover:text-red-700"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  
                  {question.options.length < 10 && (
                    <button
                      type="button"
                      onClick={() => addOption(qIndex)}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      + Add Option
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {/* Submit */}
          <div className="flex gap-4">
            <Link
              href="/dashboard"
              className="flex-1 py-3 text-center text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                isSubmitting
                  ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isSubmitting ? 'Creating...' : 'Create Survey'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

