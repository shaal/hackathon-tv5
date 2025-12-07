/**
 * Social Connections Service
 * Manages user connections, requests, and social filtering
 */

import type {
  ConnectionRequest,
  Connection,
  UserSettings,
  UserProfile,
  SocialFilterOptions,
  SocialRecommendation,
} from '@/types/social';
import type { WatchHistoryEntry } from '@/types/media';

// In-memory stores (would be database in production)
const connectionRequestsStore = new Map<string, ConnectionRequest>();
const connectionsStore = new Map<string, Connection>();
const userSettingsStore = new Map<string, UserSettings>();
const userWatchHistoryStore = new Map<string, WatchHistoryEntry[]>();

let requestIdCounter = 1;
let connectionIdCounter = 1;

// --- User Settings ---

export async function getUserSettings(userId: string): Promise<UserSettings> {
  let settings = userSettingsStore.get(userId);
  if (!settings) {
    settings = {
      userId,
      allowPublicFollow: false,
      displayName: `User ${userId}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    userSettingsStore.set(userId, settings);
  }
  return settings;
}

export async function updateUserSettings(
  userId: string,
  updates: Partial<Pick<UserSettings, 'allowPublicFollow' | 'displayName' | 'avatarUrl'>>
): Promise<UserSettings> {
  const settings = await getUserSettings(userId);
  const updated = { ...settings, ...updates, updatedAt: new Date() };
  userSettingsStore.set(userId, updated);
  return updated;
}

// --- Connection Requests ---

export async function sendConnectionRequest(
  fromUserId: string,
  toUserId: string
): Promise<ConnectionRequest | { connected: true }> {
  if (fromUserId === toUserId) {
    throw new Error('Cannot connect to yourself');
  }

  // Check if already connected
  const existing = await getConnection(fromUserId, toUserId);
  if (existing) {
    throw new Error('Already connected');
  }

  // Check if target allows public follow
  const targetSettings = await getUserSettings(toUserId);
  if (targetSettings.allowPublicFollow) {
    // Auto-approve: create connection immediately
    await createConnection(fromUserId, toUserId);
    return { connected: true };
  }

  // Check if request already exists
  const existingRequest = Array.from(connectionRequestsStore.values()).find(
    r => r.fromUserId === fromUserId && r.toUserId === toUserId && r.status === 'pending'
  );
  if (existingRequest) {
    throw new Error('Request already pending');
  }

  const request: ConnectionRequest = {
    id: `req_${requestIdCounter++}`,
    fromUserId,
    toUserId,
    status: 'pending',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  connectionRequestsStore.set(request.id, request);
  return request;
}

export async function getPendingRequests(userId: string): Promise<ConnectionRequest[]> {
  return Array.from(connectionRequestsStore.values()).filter(
    r => r.toUserId === userId && r.status === 'pending'
  );
}

export async function getOutgoingRequests(userId: string): Promise<ConnectionRequest[]> {
  return Array.from(connectionRequestsStore.values()).filter(
    r => r.fromUserId === userId && r.status === 'pending'
  );
}

export async function respondToRequest(
  requestId: string,
  userId: string,
  action: 'approve' | 'reject'
): Promise<ConnectionRequest> {
  const request = connectionRequestsStore.get(requestId);
  if (!request) {
    throw new Error('Request not found');
  }
  if (request.toUserId !== userId) {
    throw new Error('Not authorized to respond to this request');
  }
  if (request.status !== 'pending') {
    throw new Error('Request already processed');
  }

  request.status = action === 'approve' ? 'approved' : 'rejected';
  request.updatedAt = new Date();
  connectionRequestsStore.set(requestId, request);

  if (action === 'approve') {
    await createConnection(request.fromUserId, request.toUserId);
  }

  return request;
}

// --- Connections ---

async function createConnection(userId: string, connectedUserId: string): Promise<Connection> {
  const connection: Connection = {
    id: `conn_${connectionIdCounter++}`,
    userId,
    connectedUserId,
    groups: [],
    createdAt: new Date(),
  };
  connectionsStore.set(connection.id, connection);
  return connection;
}

export async function getConnection(
  userId: string,
  connectedUserId: string
): Promise<Connection | undefined> {
  return Array.from(connectionsStore.values()).find(
    c => c.userId === userId && c.connectedUserId === connectedUserId
  );
}

export async function getConnections(userId: string): Promise<Connection[]> {
  return Array.from(connectionsStore.values()).filter(c => c.userId === userId);
}

export async function removeConnection(userId: string, connectedUserId: string): Promise<void> {
  const connection = await getConnection(userId, connectedUserId);
  if (connection) {
    connectionsStore.delete(connection.id);
  }
}

export async function updateConnectionGroups(
  userId: string,
  connectedUserId: string,
  groups: string[]
): Promise<Connection> {
  const connection = await getConnection(userId, connectedUserId);
  if (!connection) {
    throw new Error('Connection not found');
  }
  connection.groups = groups;
  connectionsStore.set(connection.id, connection);
  return connection;
}

export async function getConnectionsByGroup(userId: string, group: string): Promise<Connection[]> {
  const connections = await getConnections(userId);
  return connections.filter(c => c.groups.includes(group));
}

export async function getUserGroups(userId: string): Promise<string[]> {
  const connections = await getConnections(userId);
  const groups = new Set<string>();
  connections.forEach(c => c.groups.forEach(g => groups.add(g)));
  return Array.from(groups);
}

// --- User Profiles ---

export async function getUserProfile(
  userId: string,
  requestingUserId?: string
): Promise<UserProfile> {
  const settings = await getUserSettings(userId);
  const connections = await getConnections(userId);

  let isConnected = false;
  let hasPendingRequest = false;

  if (requestingUserId && requestingUserId !== userId) {
    const connection = await getConnection(requestingUserId, userId);
    isConnected = !!connection;

    if (!isConnected) {
      const pendingRequest = Array.from(connectionRequestsStore.values()).find(
        r => r.fromUserId === requestingUserId && r.toUserId === userId && r.status === 'pending'
      );
      hasPendingRequest = !!pendingRequest;
    }
  }

  return {
    userId,
    displayName: settings.displayName,
    avatarUrl: settings.avatarUrl,
    allowPublicFollow: settings.allowPublicFollow,
    connectionCount: connections.length,
    isConnected,
    hasPendingRequest,
  };
}

// --- Social Filtering ---

export async function getNetworkWatchHistory(
  userId: string,
  options?: SocialFilterOptions
): Promise<Map<number, SocialRecommendation>> {
  let connections = await getConnections(userId);

  // Filter by groups if specified
  if (options?.filterByGroups?.length && !options.includeAllConnections) {
    connections = connections.filter(c =>
      c.groups.some(g => options.filterByGroups!.includes(g))
    );
  }

  const socialMap = new Map<number, SocialRecommendation>();

  for (const connection of connections) {
    const watchHistory = userWatchHistoryStore.get(connection.connectedUserId) || [];
    const connectedUserSettings = await getUserSettings(connection.connectedUserId);

    for (const entry of watchHistory) {
      const key = entry.contentId;
      const existing = socialMap.get(key);

      const recommender = {
        userId: connection.connectedUserId,
        displayName: connectedUserSettings.displayName,
        rating: entry.rating,
        watchedAt: entry.watchedAt,
      };

      if (existing) {
        existing.recommendedBy.push(recommender);
        existing.socialScore = calculateSocialScore(existing.recommendedBy);
      } else {
        socialMap.set(key, {
          contentId: entry.contentId,
          mediaType: entry.mediaType,
          recommendedBy: [recommender],
          socialScore: calculateSocialScore([recommender]),
        });
      }
    }
  }

  return socialMap;
}

function calculateSocialScore(
  recommenders: SocialRecommendation['recommendedBy']
): number {
  let score = 0;
  for (const r of recommenders) {
    // Base score for each person who watched
    score += 0.2;
    // Bonus for high rating
    if (r.rating && r.rating >= 7) {
      score += 0.15;
    }
    // Bonus for recent watch
    if (r.watchedAt) {
      const daysSince = (Date.now() - r.watchedAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 7) score += 0.1;
      else if (daysSince < 30) score += 0.05;
    }
  }
  return Math.min(1, score);
}

export async function filterBySocialNetwork(
  userId: string,
  contentIds: { id: number; mediaType: 'movie' | 'tv' }[],
  options?: SocialFilterOptions
): Promise<SocialRecommendation[]> {
  const networkHistory = await getNetworkWatchHistory(userId, options);

  return contentIds
    .map(({ id }) => networkHistory.get(id))
    .filter((rec): rec is SocialRecommendation => rec !== undefined)
    .sort((a, b) => b.socialScore - a.socialScore);
}

// --- Mock Data Helpers (for testing) ---

export async function setUserWatchHistory(
  userId: string,
  history: WatchHistoryEntry[]
): Promise<void> {
  userWatchHistoryStore.set(userId, history);
}

export async function addToUserWatchHistory(
  userId: string,
  entry: WatchHistoryEntry
): Promise<void> {
  const history = userWatchHistoryStore.get(userId) || [];
  history.push(entry);
  userWatchHistoryStore.set(userId, history);
}

// --- Reset (for testing) ---

export function resetSocialStore(): void {
  connectionRequestsStore.clear();
  connectionsStore.clear();
  userSettingsStore.clear();
  userWatchHistoryStore.clear();
  requestIdCounter = 1;
  connectionIdCounter = 1;
}
