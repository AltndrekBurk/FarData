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
 * Create study page.
 * Allows researchers to create new studies with questions.
 * Requires wallet connection for ownership verification.
 */
/**
 * Eligibility criteria state
 * Per docs/llms-full.txt: Use client context for personalization/analytics
 */
interface EligibilityForm {
  minFollowers: string;
  minAccountAgeDays: string;
  minCastCount: string;
  // Channel activity (per docs/external/index.md: Farcaster data integration)
  channelId: string;
  minChannelCasts: string;
  mustBeChannelMember: boolean;
}

export default function CreateSurveyPage() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [poolAmount, setPoolAmount] = useState('0');
  const [targetResponses, setTargetResponses] = useState(10);
  const [questions, setQuestions] = useState<QuestionForm[]>([
    { id: uuidv4(), text: '', options: [{ id: uuidv4(), text: '' }, { id: uuidv4(), text: '' }] }
  ]);
  const [eligibility, setEligibility] = useState<EligibilityForm>({
    minFollowers: '',
    minAccountAgeDays: '',
    minCastCount: '',
    channelId: '',
    minChannelCasts: '',
    mustBeChannelMember: false,
  });
  const [showEligibility, setShowEligibility] = useState(false);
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
      connect({ connector: coinbaseWallet({ appName: 'FarData' }) });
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
      
      // Build eligibility criteria (only non-empty, non-zero values)
      const eligibilityData: Record<string, unknown> = {};
      // Parse and only include if > 0 (to avoid storing meaningless 0 values)
      const minFollowers = parseInt(eligibility.minFollowers);
      const minAccountAgeDays = parseInt(eligibility.minAccountAgeDays);
      const minCastCount = parseInt(eligibility.minCastCount);
      const minChannelCasts = parseInt(eligibility.minChannelCasts);
      
      if (minFollowers > 0) eligibilityData.minFollowers = minFollowers;
      if (minAccountAgeDays > 0) eligibilityData.minAccountAgeDays = minAccountAgeDays;
      if (minCastCount > 0) eligibilityData.minCastCount = minCastCount;
      if (eligibility.channelId && eligibility.channelId.trim()) {
        eligibilityData.channelId = eligibility.channelId.trim().replace(/^\//, ''); // Remove leading /
        if (minChannelCasts > 0) eligibilityData.minChannelCasts = minChannelCasts;
        if (eligibility.mustBeChannelMember) eligibilityData.mustBeChannelMember = true;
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
          eligibility: Object.keys(eligibilityData).length > 0 ? eligibilityData : undefined,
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
          Create Study
        </h1>
        
        {/* Wallet Connection Status */}
        <div className="mb-6 p-4 bg-white border border-gray-200 rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Wallet Connection</h3>
              <p className="text-sm text-gray-500">
                {isConnected 
                  ? `Connected: ${address?.slice(0, 6)}...${address?.slice(-4)}`
                  : 'Connect wallet to create studies'}
              </p>
            </div>
            {!isConnected ? (
              <button
                type="button"
                onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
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
                placeholder="Enter study title"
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
                placeholder="Describe your research study (optional)"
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  min="0"
                  step="0.0001"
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
          
          {/* Eligibility Criteria - per docs/llms-full.txt: defer auth until value shown */}
          <div className="p-6 bg-white rounded-xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium text-gray-900">Eligibility Criteria</h2>
                <p className="text-sm text-gray-500">
                  Filter participants by Farcaster profile & activity
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEligibility(!showEligibility)}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                {showEligibility ? 'Hide' : 'Configure'}
              </button>
            </div>
            
            {showEligibility && (
              <div className="space-y-4 pt-4 border-t border-gray-100">
                {/* Profile Criteria */}
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Followers
                    </label>
                    <input
                      type="number"
                      value={eligibility.minFollowers}
                      onChange={(e) => setEligibility({...eligibility, minFollowers: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                      min="0"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Account Age (days)
                    </label>
                    <input
                      type="number"
                      value={eligibility.minAccountAgeDays}
                      onChange={(e) => setEligibility({...eligibility, minAccountAgeDays: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                      min="0"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Total Casts
                    </label>
                    <input
                      type="number"
                      value={eligibility.minCastCount}
                      onChange={(e) => setEligibility({...eligibility, minCastCount: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                      min="0"
                    />
                  </div>
                </div>
                
                {/* Channel Criteria - per docs/external/index.md: Farcaster channel integration */}
                <div className="pt-4 border-t border-gray-100">
                  <h3 className="text-sm font-medium text-gray-900 mb-3">
                    📢 Channel Activity (Optional)
                  </h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Target users active in a specific Farcaster channel
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Channel ID
                      </label>
                      <input
                        type="text"
                        value={eligibility.channelId}
                        onChange={(e) => setEligibility({...eligibility, channelId: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="base, farcaster, etc."
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Min Channel Casts
                      </label>
                      <input
                        type="number"
                        value={eligibility.minChannelCasts}
                        onChange={(e) => setEligibility({...eligibility, minChannelCasts: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="0"
                        min="0"
                        disabled={!eligibility.channelId}
                      />
                    </div>
                  </div>
                  
                  <div className="mt-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={eligibility.mustBeChannelMember}
                        onChange={(e) => setEligibility({...eligibility, mustBeChannelMember: e.target.checked})}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        disabled={!eligibility.channelId}
                      />
                      <span className="text-sm text-gray-700">
                        Must be a member of the channel
                      </span>
                    </label>
                  </div>
                </div>
                
                {/* Eligibility Summary - only show if meaningful criteria set */}
                {(parseInt(eligibility.minFollowers) > 0 || parseInt(eligibility.minAccountAgeDays) > 0 || parseInt(eligibility.minCastCount) > 0 || eligibility.channelId.trim()) && (
                  <div className="p-4 bg-amber-50 rounded-lg">
                    <p className="text-sm text-amber-700 font-medium mb-1">Eligibility Summary:</p>
                    <ul className="text-sm text-amber-600 space-y-1">
                      {parseInt(eligibility.minFollowers) > 0 && <li>• Min {eligibility.minFollowers} followers</li>}
                      {parseInt(eligibility.minAccountAgeDays) > 0 && <li>• Account at least {eligibility.minAccountAgeDays} days old</li>}
                      {parseInt(eligibility.minCastCount) > 0 && <li>• Min {eligibility.minCastCount} total casts</li>}
                      {eligibility.channelId.trim() && (
                        <>
                          <li>• Active in /{eligibility.channelId} channel</li>
                          {parseInt(eligibility.minChannelCasts) > 0 && <li>  → Min {eligibility.minChannelCasts} casts in channel</li>}
                          {eligibility.mustBeChannelMember && <li>  → Must be channel member</li>}
                        </>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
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
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {isSubmitting ? 'Creating...' : 'Create Study'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

