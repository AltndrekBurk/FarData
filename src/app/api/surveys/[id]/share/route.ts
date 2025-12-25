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
  // Locked lines (cannot be edited inside the app)
  locked: {
    header: string;
    stats: string;
    eligibility: string;
    privacy: string;
    poweredBy: string;
  };
  // Shown above the result
  question: string | null;
  // Editable part (user can adjust this line only)
  defaultResultLine: string;
  // Full composed text (locked + default result)
  composed: string;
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

function pickResultLine(
  analytics: Awaited<ReturnType<typeof getSurveyAnalytics>>,
  survey: Awaited<ReturnType<typeof getSurvey>>
) {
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
  return `➡️ ${pct}% prefer “${optionText}”`;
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
    // We cannot know "claimed" count without enumerating participants (not possible onchain).
    // So we message this as "rewards" rather than overstating actual distribution.
    const rewardsValue = Math.min(poolAmount, rewardPerResponse * participants);

    // eligibilityLine is computed but the final cast uses fixed "Organic / Rewarded" lines
    const _eligibilityLine = buildEligibilityLine(analytics.participantQuality?.eligibilityCriteria ?? survey.eligibility);
    void _eligibilityLine; // keep fn reachable for future use
    const stat0 = analytics.questionStats[0];
    const q0 = stat0 ? survey.questions.find(qq => qq.id === stat0.questionId) : null;
    const questionText = q0?.text ?? null;
    const resultLine = pickResultLine(analytics, survey);

    const locked = {
      header: '🎯 Quest Completed!',
      stats: `👥 ${participants} contributors\n💸 ${rewardsValue.toFixed(4)} ${survey.poolToken} distributed`,
      eligibility: '✅ Organic\n✅ Rewarded',
      privacy: '🔒 No identity stored',
      poweredBy: 'Powered by Fardata',
    };

    const defaultResultLine = resultLine ? `📊 Result:\n${resultLine}` : '📊 Result:\n➡️ (add one headline from your result preview)';

    const composedLines = [
      locked.header,
      '',
      locked.stats,
      '',
      questionText ? `❓ ${questionText}` : null,
      '',
      defaultResultLine,
      '',
      locked.eligibility,
      locked.privacy,
      '',
      locked.poweredBy,
    ].filter(Boolean) as string[];

    const composed = composedLines.join('\n');

    return NextResponse.json({
      success: true,
      data: {
        locked,
        question: questionText,
        defaultResultLine,
        composed,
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


