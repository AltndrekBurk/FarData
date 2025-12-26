'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Trash2, Settings, List, Coins, Users, Zap, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
  minTokenBalance: string;
  tokenSymbol: string;
  mustFollowFid: string;
  minFollowDurationDays: string;
}

export default function CreateQuestPage() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();

  const [step, setStep] = useState(1);
  const totalSteps = 4;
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
    mustFollowFid: '',
    minFollowDurationDays: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handlers
  const nextStep = () => setStep(s => Math.min(s + 1, totalSteps));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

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
    if (step < totalSteps) {
      nextStep();
      return;
    }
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

      const eligibilityData: Record<string, any> = {};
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
      if (minTokenBalance > 0 && eligibility.tokenSymbol) {
        eligibilityData.minTokenBalance = eligibility.minTokenBalance;
        eligibilityData.tokenSymbol = eligibility.tokenSymbol.toUpperCase();
      }
      if (eligibility.mustFollowFid && parseInt(eligibility.mustFollowFid) > 0) {
        eligibilityData.mustFollowFid = parseInt(eligibility.mustFollowFid);
        if (eligibility.minFollowDurationDays && parseInt(eligibility.minFollowDurationDays) > 0) {
          eligibilityData.minFollowDurationDays = parseInt(eligibility.minFollowDurationDays);
        }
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
      setError(err instanceof Error ? err.message : 'Failed to create quest');
    } finally {
      setIsSubmitting(false);
    }
  };

  const rewardPerResponse = (parseFloat(poolAmount) / targetResponses).toFixed(6);

  return (
    <PageLayout maxWidth="2xl">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-[0_0_20px_rgba(0,240,255,0.3)] border border-white/20">
          <Zap className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Launch Mission
          </h1>
          <p className="text-gray-400 text-sm">
            Step {step} of {totalSteps}: {
              step === 1 ? 'Mission Intel' :
                step === 2 ? 'Reward manifest' :
                  step === 3 ? 'Targeting profiles' : 'Mission intel'
            }
          </p>
        </div>
      </div>

      {/* Step Indicators */}
      <div className="flex gap-2 mb-8">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i + 1 <= step ? 'bg-primary shadow-[0_0_10px_rgba(0,240,255,0.5)]' : 'bg-white/10'
              }`}
          />
        ))}
      </div>

      {error && (
        <GlassCard variant="glow" className="mb-6 p-4 border-red-500/30 bg-red-500/10 text-red-200">
          {error}
        </GlassCard>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 relative pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {step === 1 && (
              <GlassCard className="p-8 space-y-6 border-primary/20 bg-primary/5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Settings className="w-6 h-6 text-primary" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Mission Intel</h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider">
                      Quest Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-primary/50 focus:border-primary/50 text-white placeholder-gray-600 transition-all outline-none text-lg"
                      placeholder="e.g. Farcaster User Experience Study"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider">
                      Brief Description
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-primary/50 focus:border-primary/50 text-white placeholder-gray-600 transition-all outline-none min-h-[120px]"
                      placeholder="What is the goal of this mission?"
                      rows={4}
                    />
                  </div>
                </div>
              </GlassCard>
            )}

            {step === 2 && (
              <GlassCard className="p-8 space-y-6 border-accent/20 bg-accent/5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <Coins className="w-6 h-6 text-accent" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Reward Manifest</h2>
                </div>

                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider">
                        Total Pool (ETH)
                      </label>
                      <input
                        type="number"
                        value={poolAmount}
                        onChange={(e) => setPoolAmount(e.target.value)}
                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50 text-white transition-all outline-none text-xl font-mono"
                        min="0"
                        step="0.0001"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider">
                        Target Agents
                      </label>
                      <input
                        type="number"
                        value={targetResponses}
                        onChange={(e) => setTargetResponses(parseInt(e.target.value))}
                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-white transition-all outline-none text-xl font-mono"
                        min="1"
                        max="10000"
                        required
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-accent/10 border border-accent/20 rounded-2xl shadow-inner">
                    <div className="flex justify-between items-center text-accent">
                      <span className="text-sm font-bold uppercase tracking-widest">Payout per Agent:</span>
                      <strong className="text-2xl font-mono">{rewardPerResponse} ETH</strong>
                    </div>
                  </div>
                </div>
              </GlassCard>
            )}

            {step === 3 && (
              <GlassCard className="p-8 space-y-6 border-secondary/20 bg-secondary/5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-secondary/10">
                    <Users className="w-6 h-6 text-secondary" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Eligibility Criteria</h2>
                  <p className="text-xs text-gray-400 ml-2">Filter participants by Farcaster activity</p>
                </div>

                <div className="space-y-6">
                  {/* Profile Criteria */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-gray-400">Min Followers</label>
                      <input
                        type="number"
                        value={eligibility.minFollowers}
                        onChange={(e) => setEligibility({ ...eligibility, minFollowers: e.target.value })}
                        className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white outline-none focus:border-secondary/50"
                        placeholder="0"
                        min="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-gray-400">Min Age (Days)</label>
                      <input
                        type="number"
                        value={eligibility.minAccountAgeDays}
                        onChange={(e) => setEligibility({ ...eligibility, minAccountAgeDays: e.target.value })}
                        className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white outline-none focus:border-secondary/50"
                        placeholder="0"
                        min="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-gray-400">Min Casts</label>
                      <input
                        type="number"
                        value={eligibility.minCastCount}
                        onChange={(e) => setEligibility({ ...eligibility, minCastCount: e.target.value })}
                        className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white outline-none focus:border-secondary/50"
                        placeholder="0"
                        min="0"
                      />
                    </div>
                  </div>

                  {/* Channel Activity */}
                  <div className="pt-4 border-t border-white/10">
                    <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                      📢 Channel Activity <span className="text-[10px] text-gray-500 border border-white/10 px-1.5 py-0.5 rounded ml-2">Optional</span>
                    </h3>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Channel ID</label>
                        <input
                          type="text"
                          value={eligibility.channelId}
                          onChange={(e) => setEligibility({ ...eligibility, channelId: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-secondary/50 outline-none"
                          placeholder="e.g. base"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Min Channel Casts</label>
                        <input
                          type="number"
                          value={eligibility.minChannelCasts}
                          onChange={(e) => setEligibility({ ...eligibility, minChannelCasts: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-secondary/50 outline-none"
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

                  {/* Token Balance */}
                  <div className="pt-4 border-t border-white/10">
                    <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                      💰 Token Balance <span className="text-[10px] text-gray-500 border border-white/10 px-1.5 py-0.5 rounded ml-2">Optional</span>
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      Require participants to hold a minimum token balance on Base chain
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Token Symbol</label>
                        <select
                          value={eligibility.tokenSymbol}
                          onChange={(e) => setEligibility({ ...eligibility, tokenSymbol: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-secondary/50 outline-none appearance-none cursor-pointer"
                        >
                          <option value="ETH">ETH</option>
                          <option value="USDC">USDC</option>
                          <option value="DEGEN">DEGEN</option>
                          <option value="HIGHER">HIGHER</option>
                          <option value="BUILD">BUILD</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Min Balance</label>
                        <input
                          type="number"
                          value={eligibility.minTokenBalance}
                          onChange={(e) => setEligibility({ ...eligibility, minTokenBalance: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-secondary/50 outline-none"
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

                  {/* Follow Requirement */}
                  <div className="pt-4 border-t border-white/10">
                    <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                      👤 Follow Requirement <span className="text-[10px] text-gray-500 border border-white/10 px-1.5 py-0.5 rounded ml-2">Optional</span>
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      Require participants to follow a specific Farcaster user
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Target FID to Follow</label>
                        <input
                          type="number"
                          value={eligibility.mustFollowFid}
                          onChange={(e) => setEligibility({ ...eligibility, mustFollowFid: e.target.value })}
                          className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-secondary/50 outline-none"
                          placeholder="Enter FID (e.g. 9152)"
                          min="1"
                        />
                      </div>

                      {eligibility.mustFollowFid && (
                        <div>
                          <label className="block text-xs font-medium text-gray-400 mb-1">Min Follow Duration (Days)</label>
                          <input
                            type="number"
                            value={eligibility.minFollowDurationDays}
                            onChange={(e) => setEligibility({ ...eligibility, minFollowDurationDays: e.target.value })}
                            className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-secondary/50 outline-none"
                            placeholder="0"
                            min="0"
                          />
                        </div>
                      )}
                    </div>

                    <p className="text-[10px] text-gray-500 mt-2">
                      ℹ️ The user MUST be following this FID to be eligible.
                    </p>
                  </div>
                </div>
              </GlassCard>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <List className="w-6 h-6 text-gray-400" /> Mission Intel
                  </h2>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-5 py-2.5 text-sm font-bold bg-white text-black rounded-xl hover:bg-primary transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                  >
                    + Add Intel Step
                  </button>
                </div>

                {questions.map((question, qIndex) => (
                  <GlassCard
                    key={question.id}
                    className="p-8 border-white/10 bg-white/[0.03] relative overflow-hidden group/card"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-0 group-hover/card:opacity-100 transition-opacity">
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestion(qIndex)}
                          className="p-2 text-red-400 hover:bg-red-400/10 rounded-full"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>

                    <div className="mb-6">
                      <span className="text-[10px] font-black uppercase text-primary/60 tracking-[0.2em] mb-3 block">
                        Step {qIndex + 1} Question
                      </span>
                      <input
                        type="text"
                        value={question.text}
                        onChange={(e) => updateQuestionText(qIndex, e.target.value)}
                        className="w-full px-0 py-2 bg-transparent border-b border-white/20 focus:border-primary text-xl font-medium text-white outline-none transition-all"
                        placeholder="What information do you need?"
                        required
                      />
                    </div>

                    <div className="space-y-3">
                      {question.options.map((option, oIndex) => (
                        <div key={option.id} className="flex gap-4 items-center group/option">
                          <div className="w-2 h-2 rounded-full bg-white/20 group-hover/option:bg-primary transition-colors" />
                          <input
                            type="text"
                            value={option.text}
                            onChange={(e) => updateOptionText(qIndex, oIndex, e.target.value)}
                            className="flex-1 px-4 py-2.5 bg-black/40 border border-white/5 rounded-xl text-white outline-none focus:border-white/20 transition-all"
                            placeholder={`Response Option ${oIndex + 1}`}
                            required
                          />
                          {question.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeOption(qIndex, oIndex)}
                              className="text-gray-500 hover:text-white"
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
                          className="text-xs text-primary/60 hover:text-primary mt-2 font-bold uppercase tracking-wider transition-colors ml-6"
                        >
                          + Add Response
                        </button>
                      )}
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Wizard Controls */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-xl border-t border-white/10 z-50">
          <div className="max-w-2xl mx-auto flex gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={prevStep}
                className="flex-1 py-4 text-center text-white bg-white/5 rounded-2xl hover:bg-white/10 transition-colors font-bold border border-white/10"
              >
                Back
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="flex-1 py-4 text-center text-gray-400 bg-white/5 rounded-2xl hover:bg-white/10 transition-colors font-medium border border-transparent"
              >
                Cancel
              </Link>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex-[2] py-4 rounded-2xl font-black text-lg transition-all shadow-xl flex items-center justify-center gap-2 ${isSubmitting
                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                : 'bg-white text-black hover:bg-primary hover:text-black hover:shadow-primary/40'
                }`}
            >
              {isSubmitting ? 'Deploying...' : (step === totalSteps ? 'Launch Mission' : 'Continue')}
              {step < totalSteps && <ChevronRight className="w-6 h-6" />}
              {step === totalSteps && !isSubmitting && <Zap className="w-5 h-5 fill-current" />}
            </button>
          </div>
        </div>
      </form>
    </PageLayout>
  );
}
