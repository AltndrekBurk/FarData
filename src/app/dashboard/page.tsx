'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAccount, useConnect } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';
import { Survey } from '~/lib/db/schema';
import { SurveyCard } from '~/components/survey/SurveyCard';

/**
 * Company dashboard page.
 * Shows all surveys created by the connected wallet.
 * Requires wallet connection for access.
 */
export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchSurveys() {
      if (!address) {
        setLoading(false);
        return;
      }
      
      try {
        // Fetch only surveys owned by this wallet
        const response = await fetch(`/api/surveys?owner=${address}`);
        const data = await response.json();
        
        if (data.success) {
          setSurveys(data.data);
        } else {
          setError(data.error);
        }
      } catch (_err) {
        setError('Failed to load surveys');
      } finally {
        setLoading(false);
      }
    }
    
    if (isConnected && address) {
      fetchSurveys();
    } else {
      setLoading(false);
    }
  }, [isConnected, address]);
  
  // Wallet not connected
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl border border-gray-200 max-w-md">
          <div className="text-4xl mb-4">🔐</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Connect Wallet
          </h2>
          <p className="text-gray-600 mb-6">
            Connect your wallet to access the company dashboard and manage your surveys.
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
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Manage your surveys • {address?.slice(0, 6)}...{address?.slice(-4)}
            </p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/"
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Home
            </Link>
            <Link
              href="/dashboard/create"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create Survey
            </Link>
          </div>
        </div>
        
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}
        
        {surveys.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📊</div>
            <h2 className="text-xl font-medium text-gray-900 mb-2">
              No Surveys Yet
            </h2>
            <p className="text-gray-600 mb-6">
              Create your first survey to start collecting responses
            </p>
            <Link
              href="/dashboard/create"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 inline-block"
            >
              Create Survey
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {surveys.map(survey => (
              <Link 
                key={survey.id} 
                href={`/dashboard/${survey.id}`}
                className="block"
              >
                <SurveyCard survey={survey} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

