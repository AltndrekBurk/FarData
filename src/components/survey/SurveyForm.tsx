'use client';

import { useState, useRef, useEffect } from 'react';
import { Survey, Answer } from '~/lib/db/schema';
import { GlassCard } from '~/components/ui/GlassCard';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ChevronRight, ChevronLeft, CheckCircle2, Sparkles } from 'lucide-react';

interface SurveyFormProps {
  survey: Survey;
  onSubmit: (answers: Answer[]) => void;
  isSubmitting: boolean;
}

/**
 * Survey question form.
 * Refactored to a step-by-step "Quest" flow with gamified elements.
 */
export function SurveyForm({ survey, onSubmit, isSubmitting }: SurveyFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0); // -1 for left, 1 for right
  const [showCompletion, setShowCompletion] = useState(false);

  const currentQuestion = survey.questions[currentIndex];

  const isLastQuestion = currentIndex === survey.questions.length - 1;
  const isAnswered = answers[currentQuestion?.id] !== undefined;

  // Calculate progress
  const progress = ((Object.keys(answers).length) / survey.questions.length) * 100;

  const handleOptionSelect = (questionId: string, optionId: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionId,
    }));

    // Auto-advance after a short delay for better flow, if not the last question
    if (currentIndex < survey.questions.length - 1) {
      setTimeout(() => {
        handleNext();
      }, 400);
    }
  };

  const handleNext = () => {
    if (currentIndex < survey.questions.length - 1) {
      setDirection(1);
      setCurrentIndex(prev => prev + 1);
    } else {
      // Show completion preview before submitting
      setShowCompletion(true);
      triggerConfetti();
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex(prev => prev - 1);
    }
  };

  const triggerConfetti = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function () {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);
  };

  const handleSubmit = () => {
    const answerArray: Answer[] = Object.entries(answers).map(
      ([questionId, selectedOptionId]) => ({
        questionId,
        selectedOptionId,
      })
    );
    onSubmit(answerArray);
  };

  // Variants for slide animation
  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 50 : -50,
      opacity: 0,
      scale: 0.95,
      filter: 'blur(10px)'
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1,
      filter: 'blur(0px)'
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 50 : -50,
      opacity: 0,
      scale: 0.95,
      filter: 'blur(10px)'
    })
  };

  if (showCompletion) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center justify-center py-8 sm:py-12 text-center space-y-6 sm:space-y-8 px-4"
      >
        <GlassCard className="p-6 sm:p-12 max-w-md w-full border-primary/20 bg-primary/5 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-purple-500/5 to-transparent opacity-50" />

          <div className="relative z-10 flex flex-col items-center">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-primary to-secondary p-[2px] mb-4 sm:mb-6 shadow-[0_0_30px_rgba(0,240,255,0.3)] animate-pulse"
            >
              <div className="w-full h-full rounded-full bg-black flex items-center justify-center">
                <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
              </div>
            </motion.div>

            <motion.h2 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl sm:text-3xl font-bold text-white mb-2"
            >
              Quest Complete!
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-sm sm:text-base text-gray-400 mb-6 sm:mb-8 px-2"
            >
              You&apos;re ready to mint your proof of participation.
            </motion.p>

            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full py-3 sm:py-4 rounded-xl font-bold text-white bg-gradient-to-r from-primary to-secondary shadow-lg hover:shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all relative overflow-hidden group/btn"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isSubmitting ? 'Minting...' : 'Claim Reward'}
                {!isSubmitting && <ChevronRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />}
              </span>
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-700" />
            </motion.button>
          </div>
        </GlassCard>

        <button
          onClick={() => setShowCompletion(false)}
          className="text-gray-500 hover:text-white transition-colors text-sm"
        >
          Review my answers
        </button>
      </motion.div>
    );
  }

  // Safety check if questions are missing or index out of bounds
  if (!currentQuestion) {
    return <div className="text-white">Loading quest...</div>;
  }

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-0">
      {/* Progress Header */}
      <div className="mb-6 sm:mb-8 space-y-3 sm:space-y-4">
        <div className="flex justify-between items-end gap-4">
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-medium text-primary mb-1">Quest Progress</h2>
            <p className="text-xl sm:text-2xl font-bold text-white">
              Step {currentIndex + 1} <span className="text-gray-500 text-base sm:text-lg font-normal">/ {survey.questions.length}</span>
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <span className="text-xs font-mono text-gray-400">{Math.round(progress)}% XP</span>
          </div>
        </div>

        <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-secondary shadow-[0_0_10px_rgba(0,240,255,0.5)]"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Question Card Container */}
      <div className="relative min-h-[350px] sm:min-h-[400px]">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.3 },
              scale: { duration: 0.3 }
            }}
            className="w-full"
          >
            <GlassCard className="p-5 sm:p-8 border-white/10 relative overflow-hidden">
              {/* Background Pattern */}
              <div className="absolute top-0 right-0 w-48 h-48 sm:w-64 sm:h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

              <h3 className="text-lg sm:text-2xl font-medium text-white mb-6 sm:mb-8 relative z-10 leading-relaxed break-words">
                {currentQuestion.text}
              </h3>

              <div className="space-y-2.5 sm:space-y-3 relative z-10">
                {currentQuestion.options.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleOptionSelect(currentQuestion.id, option.id)}
                    className={`w-full text-left group relative p-3.5 sm:p-4 rounded-xl border transition-all duration-300 ${answers[currentQuestion.id] === option.id
                      ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(0,240,255,0.15)]'
                      : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20'
                      }`}
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className={`mt-0.5 sm:mt-1 shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center transition-colors ${answers[currentQuestion.id] === option.id
                        ? 'border-primary bg-primary'
                        : 'border-gray-500 group-hover:border-gray-300'
                        }`}>
                        {answers[currentQuestion.id] === option.id && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 500, damping: 25 }}
                            className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-black rounded-full"
                          />
                        )}
                      </div>
                      <span className={`flex-1 text-base sm:text-lg font-medium transition-colors break-words leading-snug ${answers[currentQuestion.id] === option.id ? 'text-white' : 'text-gray-300 group-hover:text-white'
                        }`}>
                        {option.text}
                      </span>
                    </div>

                    {/* Interactive shine effect on hover */}
                    <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                      <div className="absolute top-0 left-[-100%] w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent transition-transform duration-1000 group-hover:translate-x-[200%]" />
                    </div>
                  </button>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="mt-6 sm:mt-8 flex justify-between items-center gap-3">
        <button
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          className={`flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-medium transition-all text-sm sm:text-base ${currentIndex === 0
            ? 'text-gray-600 cursor-not-allowed'
            : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline">Previous</span>
          <span className="sm:hidden">Back</span>
        </button>

        <button
          onClick={handleNext}
          disabled={!isAnswered}
          className={`flex items-center gap-1.5 sm:gap-2 px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-bold transition-all shadow-lg text-sm sm:text-base ${isAnswered
            ? 'bg-white text-black hover:scale-105 hover:shadow-white/20'
            : 'bg-white/10 text-gray-500 cursor-not-allowed'
            }`}
        >
          <span className="hidden sm:inline">{isLastQuestion ? 'Finish Quest' : 'Next Step'}</span>
          <span className="sm:hidden">{isLastQuestion ? 'Finish' : 'Next'}</span>
          {isLastQuestion ? <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>
      </div>
    </div>
  );
}
