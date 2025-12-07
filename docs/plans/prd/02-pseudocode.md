# SPARC PRD: Connect/Follow/Groups Feature

## 2. Pseudocode & Algorithms

### 2.1 Connection Request Flow

```pseudocode
FUNCTION sendConnectionRequest(fromUserId, toUserId):
    // Validate
    IF fromUserId == toUserId:
        THROW "Cannot connect to yourself"
    
    IF connectionExists(fromUserId, toUserId):
        THROW "Already connected"
    
    IF pendingRequestExists(fromUserId, toUserId):
        THROW "Request already pending"
    
    // Check public follow mode
    targetSettings = getUserSettings(toUserId)
    
    IF targetSettings.allowPublicFollow:
        // Auto-approve: create connection immediately
        createConnection(fromUserId, toUserId)
        RETURN { connected: true }
    
    // Create pending request
    request = {
        id: generateId(),
        fromUserId: fromUserId,
        toUserId: toUserId,
        status: "pending",
        createdAt: now()
    }
    
    saveRequest(request)
    RETURN request
```

### 2.2 Request Response Flow

```pseudocode
FUNCTION respondToRequest(requestId, userId, action):
    request = getRequest(requestId)
    
    // Authorization check
    IF request.toUserId != userId:
        THROW "Not authorized"
    
    IF request.status != "pending":
        THROW "Already processed"
    
    // Process response
    IF action == "approve":
        request.status = "approved"
        createConnection(request.fromUserId, request.toUserId)
    ELSE:
        request.status = "rejected"
    
    request.updatedAt = now()
    saveRequest(request)
    
    RETURN request
```

### 2.3 Social Score Calculation

```pseudocode
FUNCTION calculateSocialScore(recommenders):
    score = 0
    
    FOR EACH recommender IN recommenders:
        // Base score for watching
        score += 0.2
        
        // Bonus for high rating
        IF recommender.rating >= 7:
            score += 0.15
        
        // Recency bonus
        daysSinceWatch = daysBetween(recommender.watchedAt, now())
        IF daysSinceWatch < 7:
            score += 0.10
        ELSE IF daysSinceWatch < 30:
            score += 0.05
    
    // Cap at 1.0
    RETURN min(score, 1.0)
```

### 2.4 Network Watch History Aggregation

```pseudocode
FUNCTION getNetworkWatchHistory(userId, options):
    connections = getConnections(userId)
    
    // Filter by groups if specified
    IF options.filterByGroups AND NOT options.includeAllConnections:
        connections = connections.filter(c => 
            c.groups.intersects(options.filterByGroups)
        )
    
    socialMap = new Map<contentId, SocialRecommendation>()
    
    FOR EACH connection IN connections:
        watchHistory = getWatchHistory(connection.connectedUserId)
        userSettings = getUserSettings(connection.connectedUserId)
        
        FOR EACH entry IN watchHistory:
            recommender = {
                userId: connection.connectedUserId,
                displayName: userSettings.displayName,
                rating: entry.rating,
                watchedAt: entry.watchedAt
            }
            
            IF socialMap.has(entry.contentId):
                existing = socialMap.get(entry.contentId)
                existing.recommendedBy.push(recommender)
                existing.socialScore = calculateSocialScore(existing.recommendedBy)
            ELSE:
                socialMap.set(entry.contentId, {
                    contentId: entry.contentId,
                    mediaType: entry.mediaType,
                    recommendedBy: [recommender],
                    socialScore: calculateSocialScore([recommender])
                })
    
    RETURN socialMap
```

### 2.5 Group-Based Filtering

```pseudocode
FUNCTION filterRecommendationsByGroup(userId, recommendations, groupNames):
    // Get connections in specified groups
    relevantConnections = new Set()
    
    FOR EACH groupName IN groupNames:
        connections = getConnectionsByGroup(userId, groupName)
        FOR EACH conn IN connections:
            relevantConnections.add(conn.connectedUserId)
    
    // Filter recommendations to only those from relevant connections
    RETURN recommendations.filter(rec =>
        rec.recommendedBy.some(r => 
            relevantConnections.has(r.userId)
        )
    )
```

### 2.6 Connection Graph Queries

```pseudocode
// Check if two users are connected (either direction)
FUNCTION areConnected(userA, userB):
    RETURN connectionExists(userA, userB) OR connectionExists(userB, userA)

// Get mutual connections
FUNCTION getMutualConnections(userA, userB):
    connectionsA = getConnections(userA).map(c => c.connectedUserId)
    connectionsB = getConnections(userB).map(c => c.connectedUserId)
    
    RETURN connectionsA.intersect(connectionsB)

// Get all unique groups for a user
FUNCTION getUserGroups(userId):
    connections = getConnections(userId)
    groups = new Set()
    
    FOR EACH conn IN connections:
        FOR EACH group IN conn.groups:
            groups.add(group)
    
    RETURN Array.from(groups)
```

### 2.7 Data Flow Diagram

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   User A    │────▶│  Connection  │────▶│   User B    │
│             │     │   Request    │     │             │
└─────────────┘     └──────────────┘     └─────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │   Approve/   │
                    │   Reject     │
                    └──────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
       ┌──────────────┐          ┌──────────────┐
       │  Connection  │          │   Request    │
       │   Created    │          │   Rejected   │
       └──────────────┘          └──────────────┘
              │
              ▼
       ┌──────────────┐
       │  User A can  │
       │  see User B  │
       │  watch data  │
       └──────────────┘
```
