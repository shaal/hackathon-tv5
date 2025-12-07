# SPARC PRD: Connect/Follow/Groups Feature

## 3. Architecture

### 3.1 System Overview

```
┌────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Web App    │  │  Mobile App  │  │   Chrome     │          │
│  │   (Next.js)  │  │   (Future)   │  │   Extension  │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                        API Layer                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Next.js API Routes                     │  │
│  │  /api/connections    /api/social/recommendations          │  │
│  │  /api/connections/requests    /api/users/[userId]         │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                      Service Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Social     │  │  Preferences │  │    TMDB      │          │
│  │   Service    │  │   Service    │  │   Service    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                       Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  In-Memory   │  │   Firestore  │  │   Vector DB  │          │
│  │   (Dev)      │  │   (Prod)     │  │  (Embeddings)│          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────────────────────────────────────────────┘
```

### 3.2 Data Models

#### 3.2.1 Connection Request
```typescript
interface ConnectionRequest {
  id: string;                    // Unique identifier
  fromUserId: string;            // Requester
  toUserId: string;              // Target user
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}
```

#### 3.2.2 Connection
```typescript
interface Connection {
  id: string;                    // Unique identifier
  userId: string;                // Owner of this connection record
  connectedUserId: string;       // The connected user
  groups: string[];              // Private tags (e.g., ["family", "cinephiles"])
  createdAt: Date;
}
```

#### 3.2.3 User Settings
```typescript
interface UserSettings {
  userId: string;
  allowPublicFollow: boolean;    // Anyone can follow without approval
  displayName: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### 3.2.4 Social Recommendation
```typescript
interface SocialRecommendation {
  contentId: number;
  mediaType: 'movie' | 'tv';
  recommendedBy: {
    userId: string;
    displayName: string;
    rating?: number;
    watchedAt?: Date;
  }[];
  socialScore: number;           // 0-1 based on network engagement
}
```

### 3.3 API Design

#### 3.3.1 Connections API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/connections?userId=X&group=Y` | List connections, optionally filtered by group |
| POST | `/api/connections` | Send connection request |
| PUT | `/api/connections` | Update connection groups |
| DELETE | `/api/connections` | Remove connection |

#### 3.3.2 Connection Requests API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/connections/requests?userId=X&type=incoming` | Get pending requests |
| POST | `/api/connections/requests` | Respond to request (approve/reject) |

#### 3.3.3 Social Recommendations API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/social/recommendations?userId=X&groups=Y,Z` | Get network-filtered content |

#### 3.3.4 User API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/[userId]` | Get user profile |
| PUT | `/api/users/[userId]` | Update user settings |

### 3.4 Database Schema (Production)

```sql
-- Connection Requests
CREATE TABLE connection_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id VARCHAR(255) NOT NULL,
  to_user_id VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(from_user_id, to_user_id),
  INDEX idx_to_user_status (to_user_id, status),
  INDEX idx_from_user (from_user_id)
);

-- Connections
CREATE TABLE connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255) NOT NULL,
  connected_user_id VARCHAR(255) NOT NULL,
  groups JSONB DEFAULT '[]',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(user_id, connected_user_id),
  INDEX idx_user_id (user_id),
  INDEX idx_groups USING GIN (groups)
);

-- User Settings
CREATE TABLE user_settings (
  user_id VARCHAR(255) PRIMARY KEY,
  allow_public_follow BOOLEAN DEFAULT FALSE,
  display_name VARCHAR(255),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3.5 Security Considerations

| Concern | Mitigation |
|---------|------------|
| Unauthorized access | Validate userId matches session |
| Request spam | Rate limit: 50 requests/day per user |
| Data scraping | Pagination limits, no bulk export |
| Group privacy | Groups stored only on owner's connection |
| Profile enumeration | No public user search (v1) |

### 3.6 Caching Strategy

```
┌─────────────────┐
│   Request       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────┐
│  Check Cache    │────▶│  Cache Hit?     │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │ Miss                  │ Hit
         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐
│  Query DB       │     │  Return Cached  │
└────────┬────────┘     └─────────────────┘
         │
         ▼
┌─────────────────┐
│  Update Cache   │
│  TTL: 5 min     │
└─────────────────┘
```

**Cache Keys:**
- `connections:{userId}` - User's connection list
- `settings:{userId}` - User settings
- `social_recs:{userId}:{groups}` - Social recommendations

### 3.7 Integration Points

| System | Integration |
|--------|-------------|
| Auth | User ID from session/JWT |
| TMDB | Content metadata enrichment |
| Vector Search | Semantic similarity for content |
| Preferences | Watch history for social scoring |
| Analytics | Track social feature usage |
