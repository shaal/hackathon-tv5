/**
 * Connection Requests API
 * GET /api/connections/requests - Get pending requests
 * POST /api/connections/requests - Respond to request (approve/reject)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getPendingRequests,
  getOutgoingRequests,
  respondToRequest,
  getUserSettings,
} from '@/lib/social';

const RespondSchema = z.object({
  userId: z.string(),
  requestId: z.string(),
  action: z.enum(['approve', 'reject']),
});

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get('userId');
  const type = searchParams.get('type') || 'incoming'; // 'incoming' or 'outgoing'

  if (!userId) {
    return NextResponse.json(
      { success: false, error: 'userId is required' },
      { status: 400 }
    );
  }

  try {
    const requests = type === 'outgoing'
      ? await getOutgoingRequests(userId)
      : await getPendingRequests(userId);

    // Enrich with user info
    const enrichedRequests = await Promise.all(
      requests.map(async (req) => {
        const otherUserId = type === 'outgoing' ? req.toUserId : req.fromUserId;
        const settings = await getUserSettings(otherUserId);
        return {
          ...req,
          user: {
            userId: otherUserId,
            displayName: settings.displayName,
            avatarUrl: settings.avatarUrl,
          },
        };
      })
    );

    return NextResponse.json({
      success: true,
      requests: enrichedRequests,
    });
  } catch (error) {
    console.error('Get requests error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, requestId, action } = RespondSchema.parse(body);

    const result = await respondToRequest(requestId, userId, action);

    return NextResponse.json({
      success: true,
      request: result,
      message: action === 'approve' ? 'Connection approved' : 'Connection rejected',
    });
  } catch (error) {
    console.error('Respond to request error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request', details: error.errors },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to respond to request' },
      { status: 500 }
    );
  }
}
