'use client';

import Link from 'next/link';

/**
 * My Surveys / My Earnings page.
 * 
 * Per .cursorrules:
 * - "participant wallet address linked to responses" is FORBIDDEN
 * - Responses are stored anonymously without identity
 * 
 * This page explains the privacy-first approach.
 * Users can track their earnings via transaction hashes on Base.
 */
export default function MySurveysPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-indigo-900 p-4">
      <div className="max-w-2xl mx-auto py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white font-serif">My Earnings</h1>
          <Link
            href="/"
            className="px-4 py-2 text-indigo-200 hover:text-white transition-colors"
          >
            ← Home
          </Link>
        </div>
        
        {/* Privacy First Card */}
        <div className="bg-amber-50 rounded-3xl border-4 border-amber-100 p-8 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 mb-4 font-serif">
            Privacy First Design
          </h2>
          
          <p className="text-gray-600 mb-6 leading-relaxed">
            FarData is built with <span className="font-semibold text-indigo-600">complete privacy</span> in mind. 
            Your survey responses are stored <span className="font-semibold">anonymously</span> — 
            we never link your wallet address or Farcaster identity to your answers.
          </p>
          
          <div className="bg-indigo-50 rounded-2xl p-6 mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-3">What this means:</h3>
            <ul className="space-y-3 text-gray-600">
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-0.5">✓</span>
                <span>Your Farcaster identity (FID) is used only for eligibility verification, then <span className="font-medium">immediately deleted</span></span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-0.5">✓</span>
                <span>Your wallet address is used only to send your reward, then <span className="font-medium">never stored</span></span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-0.5">✓</span>
                <span>No one — including companies — can see which surveys you completed</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-green-500 mt-0.5">✓</span>
                <span>Your rewards are sent directly to your wallet on Base</span>
              </li>
            </ul>
          </div>
          
          <div className="bg-amber-100/50 rounded-2xl p-6 mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-3">Track Your Earnings:</h3>
            <p className="text-gray-600 mb-3">
              After completing a survey, you&apos;ll receive a transaction hash. 
              Use it to track your payment on Base:
            </p>
            <a
              href="https://basescan.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-xl text-indigo-600 hover:bg-indigo-50 transition-colors font-medium"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              View on BaseScan
            </a>
          </div>
          
          <Link
            href="/surveys"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-semibold hover:shadow-lg transition-all"
          >
            Browse Surveys
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>
        
        {/* Why Privacy Matters */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 text-center">
            <div className="text-3xl mb-2">🔒</div>
            <h3 className="font-medium text-white mb-1">No Tracking</h3>
            <p className="text-sm text-indigo-200">
              Your identity is never linked to your responses
            </p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 text-center">
            <div className="text-3xl mb-2">🗑️</div>
            <h3 className="font-medium text-white mb-1">Instant Deletion</h3>
            <p className="text-sm text-indigo-200">
              FID & wallet deleted after each survey
            </p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 text-center">
            <div className="text-3xl mb-2">⚡</div>
            <h3 className="font-medium text-white mb-1">Direct Payments</h3>
            <p className="text-sm text-indigo-200">
              Rewards sent straight to your wallet
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
