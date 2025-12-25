/**
 * Share Results API Route (Draft Only)
 *
 * POST /api/surveys/[id]/share
 *
 * Returns an auto-generated cast text draft for the quest owner to share.
 * - Aggregate only (never individual responses)
 * - No identity data returned
 *
 * Note:
 * - Posting a cast "on behalf of" a user requires Farcaster signer custody flows.
 * - Phase 1 UX here: generate a draft; user can edit and share from their own account.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { ApiResponse } from '~/lib/db/schema';
import { getSurvey, isOwner } from '~/lib/db/surveys';
import { getSurveyAnalytics } from '~/lib/db/responses';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ShareRequestSchema = z.object({
  wallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

interface ShareDraftResponse {
  draft: string;
  // Convenience URL for Warpcast composer (web fallback)
  warpcastComposeUrl: string;
}

function buildEligibilityLine(criteria: unknown): string {
  // Keep it short and non-identifying.
  // We intentionally do NOT include token symbol / exact thresholds if not present.
  if (!criteria || typeof criteria !== 'object') return 'Eligibility checked';

  const c = criteria as {
    minFollowers?: number;
    minAccountAgeDays?: number;
    minCastCount?: number;
    channelId?: string;
    minTokenBalance?: string;
    tokenSymbol?: string;
  };

  const parts: string[] = [];
  if (c.minFollowers && c.minFollowers > 0) parts.push('established');
  if (c.minAccountAgeDays && c.minAccountAgeDays > 0) parts.push('aged');
  if (c.minCastCount && c.minCastCount > 0) parts.push('active');
  if (c.channelId) parts.push(`/${c.channelId}`);
  if (c.minTokenBalance && c.tokenSymbol) parts.push('onchain');

  if (parts.length === 0) return 'Eligibility checked';
  return `Eligibility: ${parts.join(' & ')}`;
}

function pickKeyResult(analytics: Awaited<ReturnType<typeof getSurveyAnalytics>>, survey: Awaited<ReturnType<typeof getSurvey>>) {
  if (!analytics || !survey || analytics.questionStats.length === 0) return null;
  const stat = analytics.questionStats[0];
  const q = survey.questions.find(qq => qq.id === stat.questionId);
  if (!q) return null;

  const total = Object.values(stat.optionDistribution).reduce((a, b) => a + b, 0);
  if (total <= 0) return null;

  const [topOptionId, topCount] =
    Object.entries(stat.optionDistribution).sort(([, a], [, b]) => b - a)[0] || [];
  if (!topOptionId || !topCount) return null;
  const optionText = q.options.find(o => o.id === topOptionId)?.text;
  if (!optionText) return null;

  const pct = Math.round((topCount / total) * 100);
  return `Key result: ➡️ ${pct}% chose “${optionText}”`;
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<ShareDraftResponse>>> {
  try {
    requireFeature('ANALYTICS');

    const { id } = await params;
    const body = await request.json();
    const parsed = ShareRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid wallet' }, { status: 400 });
    }

    const survey = await getSurvey(id);
    if (!survey) {
      return NextResponse.json({ success: false, error: 'Quest not found' }, { status: 404 });
    }

    const ownerOk = await isOwner(id, parsed.data.wallet);
    if (!ownerOk) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const analytics = await getSurveyAnalytics(id);
    if (!analytics) {
      return NextResponse.json({ success: false, error: 'Analytics not found' }, { status: 404 });
    }

    // Aggregate numbers only
    const participants = analytics.responseCount;
    const poolAmount = parseFloat(survey.poolAmount || '0');
    const rewardPerResponse = poolAmount > 0 ? poolAmount / survey.targetResponses : 0;
    const distributed = Math.min(poolAmount, rewardPerResponse * participants);

    const eligibilityLine = buildEligibilityLine(analytics.participantQuality?.eligibilityCriteria ?? survey.eligibility);
    const keyResult = pickKeyResult(analytics, survey);

    const lines = [
      'We ran an organic, rewarded research quest on Farcaster.',
      '',
      `Participants: ${participants}`,
      `Rewards distributed: ${distributed.toFixed(4)} ${survey.poolToken}`,
      eligibilityLine,
      'No identity stored.',
      '',
      keyResult ?? 'Key result: ➡️ (add one headline from your result preview)',
      '',
      'Collected via Fardata.',
    ];

    const draft = lines.join('\n');
    const warpcastComposeUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(draft)}`;

    return NextResponse.json({
      success: true,
      data: {
        draft,
        warpcastComposeUrl,
      },
    });
  } catch (error) {
    console.error('Error generating share draft:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to generate draft' },
      { status: 500 }
    );
  }
}


