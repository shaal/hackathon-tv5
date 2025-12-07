# SPARC PRD: Connect/Follow/Groups Feature

## 4. Refinement & Iteration Plan

### 4.1 Phase 1: Core Connections (Current - Implemented)

**Status: ✅ Complete**

| Feature | Status | Notes |
|---------|--------|-------|
| Connection requests | ✅ | Send, approve, reject |
| Public follow mode | ✅ | Auto-approve when enabled |
| Private groups | ✅ | Tags on connections |
| Social filtering | ✅ | Filter by network watch history |
| Mock personas | ✅ | 5 test personas with watch history |

**Implemented Files:**
- `src/types/social.ts`
- `src/lib/social.ts`
- `src/lib/mock-personas.ts`
- `src/app/api/connections/route.ts`
- `src/app/api/connections/requests/route.ts`
- `src/app/api/social/recommendations/route.ts`
- `src/app/api/social/seed/route.ts`
- `src/app/api/users/[userId]/route.ts`

### 4.2 Phase 2: Enhanced Discovery

**Status: 🔲 Planned**

| Feature | Priority | Effort |
|---------|----------|--------|
| User search/discovery | High | Medium |
| Profile pages | High | Medium |
| Connection suggestions | Medium | High |
| Mutual connections display | Medium | Low |

**User Search Algorithm:**
```pseudocode
FUNCTION searchUsers(query, requestingUserId):
    // Search by display name (fuzzy match)
    candidates = searchByName(query)
    
    // Rank by mutual connections
    FOR EACH candidate IN candidates:
        mutuals = getMutualConnections(requestingUserId, candidate.userId)
        candidate.mutualCount = mutuals.length
        candidate.relevanceScore = calculateRelevance(candidate, mutuals)
    
    // Sort by relevance
    RETURN candidates.sortBy(c => c.relevanceScore, DESC)
```

### 4.3 Phase 3: Social Engagement

**Status: 🔲 Planned**

| Feature | Priority | Effort |
|---------|----------|--------|
| Share content with connections | High | Medium |
| "Recommend to friend" action | High | Low |
| Activity notifications | Medium | High |
| Watch party coordination | Low | High |

**Content Sharing Flow:**
```
User A watches movie → Rates 9/10 → 
  "Share with connections?" → Selects groups →
  Appears in their social recommendations with A's rating
```

### 4.4 Phase 4: Advanced Filtering

**Status: 🔲 Planned**

| Feature | Priority | Effort |
|---------|----------|--------|
| Filter by rating threshold | High | Low |
| Filter by recency | High | Low |
| "Only show highly rated" toggle | Medium | Low |
| Genre intersection filter | Medium | Medium |

**Advanced Filter Options:**
```typescript
interface AdvancedSocialFilters {
  minRating?: number;           // Only show if rated >= X
  maxDaysOld?: number;          // Only recent watches
  minRecommenders?: number;     // At least N friends watched
  requireCompleted?: boolean;   // Only fully watched content
  genreOverlap?: number[];      // Must match user's genres
}
```

### 4.5 Edge Cases & Handling

| Edge Case | Handling |
|-----------|----------|
| User deletes account | Remove all connections and requests |
| User blocks another | Prevent connection requests, hide from search |
| Empty network | Show "Add connections" prompt, fall back to trending |
| Large network (1000+) | Pagination, limit social score calculation |
| Request spam | Rate limit + temporary cooldown |
| Circular requests | A→B pending, B→A sent = auto-approve both |

### 4.6 Performance Optimizations

**Current (In-Memory):**
- O(n) connection lookup
- O(n*m) social score calculation
- Suitable for < 1000 connections

**Production Optimizations:**
```sql
-- Indexed queries for fast connection lookup
CREATE INDEX idx_connections_user ON connections(user_id);
CREATE INDEX idx_connections_groups ON connections USING GIN(groups);

-- Materialized view for social recommendations
CREATE MATERIALIZED VIEW social_recommendations AS
SELECT 
  c.user_id,
  wh.content_id,
  wh.media_type,
  COUNT(*) as recommender_count,
  AVG(wh.rating) as avg_rating,
  MAX(wh.watched_at) as latest_watch
FROM connections c
JOIN watch_history wh ON wh.user_id = c.connected_user_id
GROUP BY c.user_id, wh.content_id, wh.media_type;

-- Refresh periodically
REFRESH MATERIALIZED VIEW social_recommendations;
```

### 4.7 A/B Testing Plan

| Experiment | Hypothesis | Metric |
|------------|------------|--------|
| Social badge prominence | Larger badges increase clicks | CTR on social content |
| Default filter state | "All connections" vs "No filter" | Engagement rate |
| Recommendation threshold | Show at 1 vs 2+ recommenders | Content diversity |
| Rating display | Show avg rating vs individual | Trust signal effectiveness |

### 4.8 Migration Path

**v1 → v2 Migration:**
1. Export in-memory data to JSON
2. Transform to production schema
3. Bulk insert to database
4. Verify data integrity
5. Switch service layer to database backend
6. Deprecate in-memory store

```typescript
// Migration script structure
async function migrateToProduction() {
  const connections = exportInMemoryConnections();
  const requests = exportInMemoryRequests();
  const settings = exportInMemorySettings();
  
  await db.transaction(async (tx) => {
    await tx.insert('connections', connections);
    await tx.insert('connection_requests', requests);
    await tx.insert('user_settings', settings);
  });
  
  await verifyMigration();
}
```

### 4.9 Technical Debt Tracking

| Item | Severity | Effort to Fix |
|------|----------|---------------|
| In-memory storage | High | Medium (add DB) |
| No authentication | High | Medium (add auth) |
| No rate limiting | Medium | Low |
| No pagination | Medium | Low |
| Hardcoded mock data | Low | Low |
