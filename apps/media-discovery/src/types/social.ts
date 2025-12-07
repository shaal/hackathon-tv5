/**
 * Social connection types for the Connect/Follow/Groups feature
 */

export interface ConnectionRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

export interface Connection {
  id: string;
  userId: string;           // owner of this connection record
  connectedUserId: string;  // the person they're connected to
  groups: string[];         // private tags: ["family", "cinephiles"]
  createdAt: Date;
}

export interface UserSettings {
  userId: string;
  allowPublicFollow: boolean;  // true = anyone can follow without approval
  displayName: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  allowPublicFollow: boolean;
  connectionCount: number;
  isConnected?: boolean;        // relative to requesting user
  hasPendingRequest?: boolean;  // relative to requesting user
}

export interface SocialFilterOptions {
  userId: string;
  filterByGroups?: string[];      // only show content from these groups
  includeAllConnections?: boolean; // if true, ignore group filter
}

export interface SocialRecommendation {
  contentId: number;
  mediaType: 'movie' | 'tv';
  recommendedBy: {
    userId: string;
    displayName: string;
    rating?: number;
    watchedAt?: Date;
  }[];
  socialScore: number;  // based on how many connections watched/liked
}
