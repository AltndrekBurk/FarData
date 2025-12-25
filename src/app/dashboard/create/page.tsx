'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { ArrowLeft, Wallet, Plus, Trash2, Settings, List, Coins, Users } from 'lucide-react';
import { PageLayout } from '~/components/ui/PageLayout';
import { GlassCard } from '~/components/ui/GlassCard';

interface QuestionForm {
  id: string;
  text: string;
  options: Array<{ id: string; text: string }>;
}

interface EligibilityForm {
  minFollowers: string;
  minAccountAgeDays: string;
  minCastCount: string;
  channelId: string;
  minChannelCasts: string;
  mustBeChannelMember: boolean;
  // Token balance criteria (via Neynar API)
  minTokenBalance: string;
  tokenSymbol: string;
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
    minTokenBalance: '',
    tokenSymbol: 'ETH',
  });
  const [showEligibility, setShowEligibility] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handlers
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

    if (!isConnected || !address) {
      connect({ connector: coinbaseWallet({ appName: 'FarData' }) });
      setError('Please connect your wallet first');
      return;
    }

    setIsSubmitting(true);

    try {
      if (!title.trim()) throw new Error('Title is required');
      if (questions.some(q => !q.text.trim())) throw new Error('All questions must have text');
      if (questions.some(q => q.options.some(o => !o.text.trim()))) throw new Error('All options must have text');

      const eligibilityData: Record<string, unknown> = {};
      const minFollowers = parseInt(eligibility.minFollowers);
      const minAccountAgeDays = parseInt(eligibility.minAccountAgeDays);
      const minCastCount = parseInt(eligibility.minCastCount);
      const minChannelCasts = parseInt(eligibility.minChannelCasts);
      const minTokenBalance = parseFloat(eligibility.minTokenBalance);

      if (minFollowers > 0) eligibilityData.minFollowers = minFollowers;
      if (minAccountAgeDays > 0) eligibilityData.minAccountAgeDays = minAccountAgeDays;
      if (minCastCount > 0) eligibilityData.minCastCount = minCastCount;
      if (eligibility.channelId && eligibility.channelId.trim()) {
        eligibilityData.channelId = eligibility.channelId.trim().replace(/^\//, '');
        if (minChannelCasts > 0) eligibilityData.minChannelCasts = minChannelCasts;
        if (eligibility.mustBeChannelMember) eligibilityData.mustBeChannelMember = true;
      }
      // Token balance criteria (via Neynar API)
      if (minTokenBalance > 0 && eligibility.tokenSymbol) {
        eligibilityData.minTokenBalance = eligibility.minTokenBalance;
        eligibilityData.tokenSymbol = eligibility.tokenSymbol.toUpperCase();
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
          ownerAddress: address,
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
    <PageLayout maxWidth="2xl">
      <Link
        href="/dashboard"
        className="text-gray-400 hover:text-white mb-6 inline-flex items-center gap-2 transition-colors hover:bg-white/5 py-2 px-3 rounded-lg border border-transparent hover:border-white/10"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg">
          <Plus className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">
            Draft New Survey
          </h1>
          <p className="text-gray-400 text-sm">Deploy a new precision data mission on Farcaster</p>
        </div>
      </div>

      {/* Wallet Connection Status */}
      <GlassCard variant="default" className="mb-6 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-medium text-white text-sm">Wallet Connection</h3>
            <p className="text-xs text-gray-400">
              {isConnected
                ? `Connected: ${address?.slice(0, 6)}...${address?.slice(-4)}`
                : 'Required to fund survey rewards'}
            </p>
          </div>
        </div>
        {!isConnected ? (
          <button
            type="button"
            onClick={() => connect({ connector: coinbaseWallet({ appName: 'FarData' }) })}
            className="px-4 py-2 bg-primary text-black text-sm font-bold rounded-lg hover:bg-primary/90 transition-colors"
          >
            Connect
          </button>
        ) : (
          <span className="px-3 py-1 bg-green-500/20 text-green-400 border border-green-500/30 rounded-full text-xs font-medium">
            Connected
          </span>
        )}
      </GlassCard>

      {error && (
        <GlassCard variant="glow" className="mb-6 p-4 border-red-500/30 bg-red-500/10 text-red-200">
          {error}
        </GlassCard>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Settings className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-white">Basic Information</h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary/50 text-white placeholder-gray-600 transition-all outline-none"
              placeholder="Give your survey a catchy title"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary/50 text-white placeholder-gray-600 transition-all outline-none"
              placeholder="Describe your research study (optional)"
              rows={3}
            />
          </div>
        </GlassCard>

        {/* Rewards */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Coins className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold text-white">Rewards (ETH)</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Pool Amount
              </label>
              <input
                type="number"
                value={poolAmount}
                onChange={(e) => setPoolAmount(e.target.value)}
                className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50 text-white placeholder-gray-600 transition-all outline-none"
                min="0"
                step="0.0001"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Target Responses
              </label>
              <input
                type="number"
                value={targetResponses}
                onChange={(e) => setTargetResponses(parseInt(e.target.value))}
                className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-white placeholder-gray-600 transition-all outline-none"
                min="1"
                max="10000"
                required
              />
            </div>
          </div>

          <div className="p-4 bg-accent/10 border border-accent/20 rounded-xl">
            <p className="text-sm text-accent flex justify-between items-center">
              <span>Reward per response:</span>
              <strong className="text-lg">{rewardPerResponse} ETH</strong>
            </p>
          </div>
        </GlassCard>

        {/* Eligibility Criteria */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-secondary" />
              <div>
                <h2 className="text-lg font-bold text-white">Eligibility Criteria</h2>
                <p className="text-xs text-gray-400">Filter participants by Farcaster activity</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowEligibility(!showEligibility)}
              className="text-xs bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg text-primary border border-white/10 transition-all"
            >
              {showEligibility ? 'Hide Options' : 'Configure Options'}
            </button>
          </div>

          {showEligibility && (
            <div className="space-y-4 pt-4 border-t border-white/10 animate-in slide-in-from-top-2 fade-in">
              {/* Profile Criteria */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Min Followers
                  </label>
                  <input
                    type="number"
                    value={eligibility.minFollowers}
                    onChange={(e) => setEligibility({ ...eligibility, minFollowers: e.target.value })}
                    className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none"
                    placeholder="0"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Min Age (Days)
                  </label>
                  <input
                    type="number"
                    value={eligibility.minAccountAgeDays}
                    onChange={(e) => setEligibility({ ...eligibility, minAccountAgeDays: e.target.value })}
                    className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none"
                    placeholder="0"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Min Casts
                  </label>
                  <input
                    type="number"
                    value={eligibility.minCastCount}
                    onChange={(e) => setEligibility({ ...eligibility, minCastCount: e.target.value })}
                    className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none"
                    placeholder="0"
                    min="0"
                  />
                </div>
              </div>

              {/* Channel Criteria */}
              <div className="pt-4 border-t border-white/10">
                <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                  📢 Channel Activity <span className="text-[10px] text-gray-500 border border-white/10 px-1.5 py-0.5 rounded ml-2">Optional</span>
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Channel ID
                    </label>
                    <input
                      type="text"
                      value={eligibility.channelId}
                      onChange={(e) => setEligibility({ ...eligibility, channelId: e.target.value })}
                      className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none"
                      placeholder="e.g. base"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Min Channel Casts
                    </label>
                    <input
                      type="number"
                      value={eligibility.minChannelCasts}
                      onChange={(e) => setEligibility({ ...eligibility, minChannelCasts: e.target.value })}
                      className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none"
                      placeholder="0"
                      min="0"
                      disabled={!eligibility.channelId}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={eligibility.mustBeChannelMember}
                      onChange={(e) => setEligibility({ ...eligibility, mustBeChannelMember: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-500 bg-transparent text-primary focus:ring-primary/50"
                      disabled={!eligibility.channelId}
                    />
                    <span className="text-sm text-gray-400 group-hover:text-white transition-colors">
                      Must be a member of the channel
                    </span>
                  </label>
                </div>
              </div>

              {/* Token Balance Criteria */}
              <div className="pt-4 border-t border-white/10">
                <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                  💰 Token Balance <span className="text-[10px] text-gray-500 border border-white/10 px-1.5 py-0.5 rounded ml-2">Optional</span>
                </h3>
                <p className="text-xs text-gray-500 mb-3">
                  Require participants to hold a minimum token balance on Base chain
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Token Symbol
                    </label>
                    <select
                      value={eligibility.tokenSymbol}
                      onChange={(e) => setEligibility({ ...eligibility, tokenSymbol: e.target.value })}
                      className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none appearance-none cursor-pointer"
                    >
                      <option value="ETH">ETH</option>
                      <option value="USDC">USDC</option>
                      <option value="DEGEN">DEGEN</option>
                      <option value="HIGHER">HIGHER</option>
                      <option value="BUILD">BUILD</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Min Balance
                    </label>
                    <input
                      type="number"
                      value={eligibility.minTokenBalance}
                      onChange={(e) => setEligibility({ ...eligibility, minTokenBalance: e.target.value })}
                      className="w-full px-3 py-2 bg-black/20 border border-white/10 rounded-lg text-white text-sm focus:border-primary/50 outline-none"
                      placeholder="0.0"
                      min="0"
                      step="0.0001"
                    />
                  </div>
                </div>

                <p className="text-[10px] text-gray-500 mt-2">
                  ℹ️ Balance checked via Neynar API on Base network
                </p>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Questions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <List className="w-5 h-5 text-gray-400" /> Questions
            </h2>
            <button
              type="button"
              onClick={addQuestion}
              className="px-4 py-2 text-xs font-bold bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors border border-white/10"
            >
              + Add Question
            </button>
          </div>

          {questions.map((question, qIndex) => (
            <GlassCard
              key={question.id}
              className="p-6 border-white/5 bg-white/[0.02]"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Question {qIndex + 1}
                </span>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(qIndex)}
                    className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              <div className="mb-4">
                <input
                  type="text"
                  value={question.text}
                  onChange={(e) => updateQuestionText(qIndex, e.target.value)}
                  className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary/50 text-white placeholder-gray-600 transition-all outline-none"
                  placeholder="Enter question text"
                  required
                />
              </div>

              <div className="space-y-3 pl-4 border-l-2 border-white/5">
                <label className="block text-xs font-medium text-gray-500 uppercase tracking-widest">
                  Options
                </label>

                {question.options.map((option, oIndex) => (
                  <div key={option.id} className="flex gap-2 group">
                    <input
                      type="text"
                      value={option.text}
                      onChange={(e) => updateOptionText(qIndex, oIndex, e.target.value)}
                      className="flex-1 px-4 py-2 bg-black/20 border border-white/5 rounded-lg focus:ring-1 focus:ring-white/30 text-sm text-white placeholder-gray-600 outline-none transition-all"
                      placeholder={`Option ${oIndex + 1}`}
                      required
                    />
                    {question.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(qIndex, oIndex)}
                        className="px-2 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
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
                    className="text-xs text-gray-400 hover:text-white mt-2 flex items-center gap-1 transition-colors"
                  >
                    + Add Option
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Submit */}
        <div className="pt-6 flex gap-4">
          <Link
            href="/dashboard"
            className="flex-1 py-4 text-center text-gray-400 bg-white/5 rounded-xl hover:bg-white/10 transition-colors font-medium"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`flex-1 py-4 rounded-xl font-bold text-lg transition-all shadow-xl ${isSubmitting
              ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-primary to-secondary text-white hover:shadow-primary/25 hover:scale-[1.01]'
              }`}
          >
            {isSubmitting ? 'Deploying...' : 'Deploy Survey'}
          </button>
        </div>
      </form>
    </PageLayout>
  );
}
