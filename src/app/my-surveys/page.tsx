'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { SurveyResponse } from '~/lib/db/schema';

/**
 * Extended response with survey info
 */
interface ResponseWithSurvey extends SurveyResponse {
  surveyTitle: string;
  surveyPoolToken: 'ETH' | 'USDC';
  rewardAmount: string;
}

/**
 * My Surveys / My Earnings page.
 * Shows all surveys completed by the connected wallet.
 */
export default function MySurveysPage() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  const [responses, setResponses] = useState<ResponseWithSurvey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Calculate totals
  const totalEarned = responses
    .filter(r => r.payoutTxHash)
    .reduce((sum, r) => sum + parseFloat(r.rewardAmount), 0);
  
  const pendingEarnings = responses
    .filter(r => !r.payoutTxHash)
    .reduce((sum, r) => sum + parseFloat(r.rewardAmount), 0);
  
  useEffect(() => {
    async function fetchResponses() {
      if (!address) {
        setLoading(false);
        return;
      }
      
      try {
        const response = await fetch(`/api/responses?wallet=${address}`);
        const data = await response.json();
        
        if (data.success) {
          setResponses(data.data);
        } else {
          setError(data.error);
        }
      } catch (_err) {
        setError('Failed to load responses');
      } finally {
        setLoading(false);
      }
    }
    
    if (isConnected && address) {
      fetchResponses();
    } else {
      setLoading(false);
    }
  }, [isConnected, address]);
  
  // Wallet not connected
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl border border-gray-200 max-w-md">
          <div className="text-4xl mb-4">📊</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Connect Wallet
          </h2>
          <p className="text-gray-600 mb-6">
            Connect your wallet to view your completed surveys and earnings.
          </p>
          <button
            onClick={() => connect({ connector: coinbaseWallet({ appName: 'OGevent Survey' }) })}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Surveys</h1>
            <p className="text-gray-600 mt-1">
              {address?.slice(0, 6)}...{address?.slice(-4)}
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 text-gray-600 hover:text-gray-900"
          >
            ← Home
          </Link>
        </div>
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">Completed Surveys</div>
            <div className="text-2xl font-bold text-gray-900">{responses.length}</div>
          </div>
          
          <div className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">Total Earned</div>
            <div className="text-2xl font-bold text-green-600">
              {totalEarned.toFixed(6)} ETH
            </div>
          </div>
          
          <div className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">Pending Earnings</div>
            <div className="text-2xl font-bold text-yellow-600">
              {pendingEarnings.toFixed(6)} ETH
            </div>
          </div>
        </div>
        
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}
        
        {/* Responses List */}
        {responses.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <div className="text-gray-400 text-6xl mb-4">📝</div>
            <h2 className="text-xl font-medium text-gray-900 mb-2">
              No Surveys Completed
            </h2>
            <p className="text-gray-600 mb-6">
              Complete surveys to earn rewards
            </p>
            <Link
              href="/surveys"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 inline-block"
            >
              Browse Surveys
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Survey History</h2>
            
            {responses.map((response) => (
              <div
                key={response.id}
                className="p-6 bg-white rounded-xl border border-gray-200"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {response.surveyTitle}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Completed on {new Date(response.submittedAt).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-500">
                      {response.answers.length} questions answered
                    </p>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-lg font-semibold text-gray-900">
                      {response.rewardAmount} {response.surveyPoolToken}
                    </div>
                    {response.payoutTxHash ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-700 mt-1">
                        ✓ Paid
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-700 mt-1">
                        ⏳ Pending
                      </span>
                    )}
                  </div>
                </div>
                
                {response.payoutTxHash && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <a
                      href={`https://basescan.org/tx/${response.payoutTxHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View Transaction →
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

