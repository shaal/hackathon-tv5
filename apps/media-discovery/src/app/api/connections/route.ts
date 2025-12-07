/**
 * Connections API
 * GET /api/connections - List user's connections
 * POST /api/connections - Send connection request
 * DELETE /api/connections - Remove connection
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getConnections,
  sendConnectionRequest,
  removeConnection,
  updateConnectionGroups,
  getUserSettings,
} from '@/lib/social';

const SendRequestSchema = z.object({
  userId: z.string(),
  targetUserId: z.string(),
});

const UpdateGroupsSchema = z.object({
  userId: z.string(),
  connectedUserId: z.string(),
  groups: z.array(z.string()),
});

const RemoveConnectionSchema = z.object({
  userId: z.string(),
  connectedUserId: z.string(),
});

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get('userId');
  const group = searchParams.get('group');

  if (!userId) {
    return NextResponse.json(
      { success: false, error: 'userId is required' },
      { status: 400 }
    );
  }

  try {
    let connections = await getConnections(userId);

    if (group) {
      connections = connections.filter(c => c.groups.includes(group));
    }

    // Enrich with user settings
    const enrichedConnections = await Promise.all(
      connections.map(async (conn) => {
        const settings = await getUserSettings(conn.connectedUserId);
        return {
          ...conn,
          connectedUser: {
            userId: conn.connectedUserId,
            displayName: settings.displayName,
            avatarUrl: settings.avatarUrl,
          },
        };
      })
    );

    return NextResponse.json({
      success: true,
      connections: enrichedConnections,
    });
  } catch (error) {
    console.error('Get connections error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get connections' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, targetUserId } = SendRequestSchema.parse(body);

    const result = await sendConnectionRequest(userId, targetUserId);

    if ('connected' in result) {
      return NextResponse.json({
        success: true,
        autoApproved: true,
        message: 'Connected successfully (user allows public follows)',
      });
    }

    return NextResponse.json({
      success: true,
      request: result,
      message: 'Connection request sent',
    });
  } catch (error) {
    console.error('Send connection request error:', error);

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
      { success: false, error: 'Failed to send connection request' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, connectedUserId, groups } = UpdateGroupsSchema.parse(body);

    const connection = await updateConnectionGroups(userId, connectedUserId, groups);

    return NextResponse.json({
      success: true,
      connection,
      message: 'Groups updated',
    });
  } catch (error) {
    console.error('Update groups error:', error);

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
      { success: false, error: 'Failed to update groups' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, connectedUserId } = RemoveConnectionSchema.parse(body);

    await removeConnection(userId, connectedUserId);

    return NextResponse.json({
      success: true,
      message: 'Connection removed',
    });
  } catch (error) {
    console.error('Remove connection error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to remove connection' },
      { status: 500 }
    );
  }
}
