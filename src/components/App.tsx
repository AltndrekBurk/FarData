'use client';

import Link from 'next/link';
import { APP_NAME, APP_DESCRIPTION } from '~/lib/constants';

/**
 * Main App component for the home page.
 * Provides navigation to survey browsing and company dashboard.
 */
export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            {APP_NAME}
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {APP_DESCRIPTION}
          </p>
        </div>
        
        {/* CTA Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {/* For Participants */}
          <Link 
            href="/surveys"
            className="block p-8 bg-white rounded-2xl border border-gray-200 hover:border-blue-500 hover:shadow-xl transition-all group"
          >
            <div className="text-4xl mb-4">📝</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600">
              Take Surveys
            </h2>
            <p className="text-gray-600 mb-4">
              Complete surveys and earn rewards directly to your wallet.
            </p>
            <span className="text-blue-600 font-medium group-hover:underline">
              Browse Surveys →
            </span>
          </Link>
          
          {/* My Surveys */}
          <Link 
            href="/my-surveys"
            className="block p-8 bg-white rounded-2xl border border-gray-200 hover:border-green-500 hover:shadow-xl transition-all group"
          >
            <div className="text-4xl mb-4">💰</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-2 group-hover:text-green-600">
              My Earnings
            </h2>
            <p className="text-gray-600 mb-4">
              View your completed surveys and track your earnings.
            </p>
            <span className="text-green-600 font-medium group-hover:underline">
              View My Surveys →
            </span>
          </Link>
          
          {/* For Companies */}
          <Link 
            href="/dashboard"
            className="block p-8 bg-white rounded-2xl border border-gray-200 hover:border-blue-500 hover:shadow-xl transition-all group"
          >
            <div className="text-4xl mb-4">📊</div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600">
              Create Surveys
            </h2>
            <p className="text-gray-600 mb-4">
              Create incentivized surveys and get valuable insights.
            </p>
            <span className="text-blue-600 font-medium group-hover:underline">
              Go to Dashboard →
            </span>
          </Link>
        </div>
        
        {/* How it Works */}
        <div className="bg-white rounded-2xl border border-gray-200 p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
            How It Works
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="font-medium text-gray-900 mb-2">Create Survey</h3>
              <p className="text-sm text-gray-600">
                Companies create surveys and fund reward pools
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="font-medium text-gray-900 mb-2">Participate</h3>
              <p className="text-sm text-gray-600">
                Users complete surveys anonymously
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="font-medium text-gray-900 mb-2">Earn Rewards</h3>
              <p className="text-sm text-gray-600">
                Rewards are sent directly to your wallet
              </p>
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <div className="mt-16 text-center text-sm text-gray-500">
          <p>Built on Base • Privacy First • No Identity Stored</p>
        </div>
      </div>
    </div>
  );
}
