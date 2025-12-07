/**
 * Social Demo API - Shows the full flow in a single request
 * GET /api/social/demo
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  resetSocialStore,
  seedMockPersonas,
  seedMockConnectionsForUser,
  MOCK_PERSONAS,
} from '@/lib/mock-personas';
import {
  getConnections,
  getNetworkWatchHistory,
  updateConnectionGroups,
  getUserGroups,
} from '@/lib/social';

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId') || 'demo-user';

  // Reset and seed fresh data
  resetSocialStore();
  await seedMockPersonas();
  const connectionResult = await seedMockConnectionsForUser(userId, true);

  // Get connections
  const connections = await getConnections(userId);

  // Tag some connections with groups
  if (connections.length > 0) {
    await updateConnectionGroups(userId, 'persona_cinephile', ['film-buffs', 'trusted']);
    await updateConnectionGroups(userId, 'persona_family', ['family', 'trusted']);
    await updateConnectionGroups(userId, 'persona_scifi', ['film-buffs']);
  }

  // Get updated connections with groups
  const connectionsWithGroups = await getConnections(userId);
  const userGroups = await getUserGroups(userId);

  // Get social recommendations (all connections)
  const allRecommendations = await getNetworkWatchHistory(userId);

  // Get recommendations filtered by group
  const trustedRecommendations = await getNetworkWatchHistory(userId, {
    userId,
    filterByGroups: ['trusted'],
  });

  // Format output
  const formatRecs = (recs: Map<number, any>) => {
    return Array.from(recs.values())
      .sort((a, b) => b.socialScore - a.socialScore)
      .slice(0, 10)
      .map(r => ({
        contentId: r.contentId,
        mediaType: r.mediaType,
        socialScore: r.socialScore.toFixed(2),
        recommendedBy: r.recommendedBy.map((rb: any) => ({
          name: rb.displayName,
          rating: rb.rating,
        })),
      }));
  };

  return NextResponse.json({
    success: true,
    demo: {
      userId,
      step1_seeded: {
        personas: MOCK_PERSONAS.map(p => ({
          id: p.userId,
          name: p.displayName,
          isPublic: p.allowPublicFollow,
          watchedMovies: p.watchHistory.length,
        })),
      },
      step2_connected: connectionResult,
      step3_connections: connectionsWithGroups.map(c => ({
        to: c.connectedUserId,
        groups: c.groups,
      })),
      step4_userGroups: userGroups,
      step5_allRecommendations: {
        count: allRecommendations.size,
        top10: formatRecs(allRecommendations),
      },
      step6_trustedOnlyRecommendations: {
        filter: ['trusted'],
        count: trustedRecommendations.size,
        top10: formatRecs(trustedRecommendations),
      },
    },
  });
}
