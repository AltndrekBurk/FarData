'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Microscope, ArrowLeft } from 'lucide-react';
import { Survey } from '~/lib/db/schema';
import { SurveyCard } from '~/components/survey/SurveyCard';
import { PageLayout } from '~/components/ui/PageLayout';
import { GlassCard } from '~/components/ui/GlassCard';

export default function StudiesPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSurveys() {
      try {
        const response = await fetch('/api/surveys?status=ACTIVE');
        const data = await response.json();

        if (data.success) {
          setSurveys(data.data);
        } else {
          setError(data.error);
        }
      } catch (_err) {
        setError('Failed to load studies');
      } finally {
        setLoading(false);
      }
    }

    fetchSurveys();
  }, []);

  if (loading) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <GlassCard variant="glow" className="p-8 text-center max-w-md w-full">
            <p className="text-red-400 mb-6">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-primary/20 hover:bg-primary/30 text-primary rounded-xl transition-colors border border-primary/20"
            >
              Retry
            </button>
          </GlassCard>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Explore Studies</h1>
          <p className="text-gray-400">Participate in research & earn rewards</p>
        </div>
        <Link
          href="/"
          className="px-4 py-2 text-gray-400 hover:text-white transition-colors flex items-center gap-2 hover:bg-white/5 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </div>

      {surveys.length === 0 ? (
        <GlassCard variant="default" className="text-center py-20 px-4">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
            <Microscope className="w-10 h-10 text-primary/50" />
          </div>
          <h2 className="text-xl font-medium text-white mb-2">
            No Active Studies
          </h2>
          <p className="text-gray-400">
            Check back later for new research opportunities
          </p>
        </GlassCard>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {surveys.map(survey => (
            <Link key={survey.id} href={`/surveys/${survey.id}`} className="block">
              <SurveyCard survey={survey} isResearcherView={false} />
            </Link>
          ))}
        </div>
      )}
    </PageLayout>
  );
}
