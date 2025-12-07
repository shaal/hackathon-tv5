/**
 * Social Recommendations API
 * GET /api/social/recommendations - Get content filtered by social network
 */

import { NextRequest, NextResponse } from 'next/server';
import { getNetworkWatchHistory, getConnections } from '@/lib/social';
import { getMovieDetails } from '@/lib/tmdb';
import type { SocialRecommendation } from '@/types/social';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get('userId');
  const groups = searchParams.get('groups')?.split(',').filter(Boolean);
  const limit = parseInt(searchParams.get('limit') || '20', 10);

  if (!userId) {
    return NextResponse.json(
      { success: false, error: 'userId is required' },
      { status: 400 }
    );
  }

  try {
    // Check if user has connections
    const connections = await getConnections(userId);
    if (connections.length === 0) {
      return NextResponse.json({
        success: true,
        recommendations: [],
        message: 'No connections yet. Add connections to see social recommendations.',
        connectionCount: 0,
      });
    }

    // Get social recommendations
    const networkHistory = await getNetworkWatchHistory(userId, {
      userId,
      filterByGroups: groups,
      includeAllConnections: !groups?.length,
    });

    // Sort by social score and limit
    const sortedRecs = Array.from(networkHistory.values())
      .sort((a, b) => b.socialScore - a.socialScore)
      .slice(0, limit);

    // Enrich with movie details from TMDB
    const enrichedRecs = await Promise.all(
      sortedRecs.map(async (rec) => {
        try {
          if (rec.mediaType === 'movie') {
            const details = await getMovieDetails(rec.contentId);
            return {
              ...rec,
              content: details,
            };
          }
          return rec;
        } catch {
          return rec;
        }
      })
    );

    return NextResponse.json({
      success: true,
      recommendations: enrichedRecs,
      connectionCount: connections.length,
      filteredByGroups: groups || null,
    });
  } catch (error) {
    console.error('Social recommendations error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get social recommendations' },
      { status: 500 }
    );
  }
}
