/**
 * User Profile API
 * GET /api/users/[userId] - Get user profile
 * PUT /api/users/[userId] - Update user settings
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserProfile, getUserSettings, updateUserSettings, getUserGroups } from '@/lib/social';

const UpdateSettingsSchema = z.object({
  displayName: z.string().optional(),
  avatarUrl: z.string().url().optional(),
  allowPublicFollow: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const searchParams = request.nextUrl.searchParams;
  const requestingUserId = searchParams.get('requestingUserId');

  try {
    const profile = await getUserProfile(userId, requestingUserId || undefined);
    const groups = await getUserGroups(userId);

    return NextResponse.json({
      success: true,
      profile,
      groups,
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get user profile' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  try {
    const body = await request.json();
    const updates = UpdateSettingsSchema.parse(body);

    const settings = await updateUserSettings(userId, updates);

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error('Update user settings error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
