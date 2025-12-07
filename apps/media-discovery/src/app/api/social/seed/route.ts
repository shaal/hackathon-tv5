/**
 * Mock Data Seeding API
 * POST /api/social/seed - Seed mock personas and optionally connect them to a user
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  seedMockPersonas,
  seedMockConnectionsForUser,
  getAllPersonaIds,
  MOCK_PERSONAS,
  resetSocialStore,
} from '@/lib/mock-personas';

const SeedSchema = z.object({
  userId: z.string().optional(),
  autoConnect: z.boolean().optional(),
  autoApprove: z.boolean().optional(),
  reset: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, autoConnect = false, autoApprove = true, reset = false } = SeedSchema.parse(body);

    // Reset if requested
    if (reset) {
      resetSocialStore();
    }

    // Seed mock personas
    const seedResult = await seedMockPersonas();

    let connectionResult = { connected: [] as string[], pending: [] as string[] };

    // Optionally connect user to all personas
    if (userId && autoConnect) {
      connectionResult = await seedMockConnectionsForUser(userId, autoApprove);
    }

    return NextResponse.json({
      success: true,
      seeded: {
        personas: seedResult.personas,
        personaCount: seedResult.personas.length,
      },
      connections: autoConnect ? connectionResult : null,
      message: autoConnect
        ? `Seeded ${seedResult.personas.length} personas. Connected ${connectionResult.connected.length}, pending ${connectionResult.pending.length}.`
        : `Seeded ${seedResult.personas.length} personas.`,
    });
  } catch (error) {
    console.error('Seed error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to seed data' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    availablePersonas: MOCK_PERSONAS.map(p => ({
      userId: p.userId,
      displayName: p.displayName,
      allowPublicFollow: p.allowPublicFollow,
      genres: p.preferences.favoriteGenres,
      watchedCount: p.watchHistory.length,
    })),
  });
}
