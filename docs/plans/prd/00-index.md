# SPARC PRD: Connect/Follow/Groups Feature

## Product Requirements Document Index

### Overview

This PRD defines the **Connect/Follow/Groups** feature for the AI Media Discovery Platform, enabling social content filtering based on trusted connections.

**Feature Summary:** Users can connect with others to see content recommendations filtered by their network's watch history and preferences. Connections require mutual approval (unless the target user has enabled public follow mode). Users can organize their connections with private groups/tags for filtered recommendations.

---

## Document Structure

| Document | Description | Status |
|----------|-------------|--------|
| [01-specification.md](./01-specification.md) | Requirements, user stories, acceptance criteria | ✅ Complete |
| [02-pseudocode.md](./02-pseudocode.md) | Algorithms, data flows, logic | ✅ Complete |
| [03-architecture.md](./03-architecture.md) | System design, data models, APIs | ✅ Complete |
| [04-refinement.md](./04-refinement.md) | Iteration plan, edge cases, optimizations | ✅ Complete |
| [05-completion.md](./05-completion.md) | Testing, deployment, success metrics | ✅ Complete |

---

## Quick Reference

### Core Concepts

| Concept | Description |
|---------|-------------|
| **Connection** | Bi-directional relationship allowing content visibility |
| **Connection Request** | Pending approval for private users |
| **Public Follow** | User setting to allow anyone to follow without approval |
| **Groups** | Private tags on connections (only visible to owner) |
| **Social Score** | Calculated relevance based on network engagement |

### API Endpoints

```
POST   /api/connections              - Send connection request
GET    /api/connections              - List connections
PUT    /api/connections              - Update connection groups
DELETE /api/connections              - Remove connection

GET    /api/connections/requests     - Get pending requests
POST   /api/connections/requests     - Approve/reject request

GET    /api/social/recommendations   - Get network-filtered content
POST   /api/social/seed              - Seed mock data (dev)

GET    /api/users/[userId]           - Get user profile
PUT    /api/users/[userId]           - Update settings
```

### Implementation Status

| Component | File | Status |
|-----------|------|--------|
| Types | `src/types/social.ts` | ✅ |
| Service | `src/lib/social.ts` | ✅ |
| Mock Data | `src/lib/mock-personas.ts` | ✅ |
| Connections API | `src/app/api/connections/route.ts` | ✅ |
| Requests API | `src/app/api/connections/requests/route.ts` | ✅ |
| Social Recs API | `src/app/api/social/recommendations/route.ts` | ✅ |
| Seed API | `src/app/api/social/seed/route.ts` | ✅ |
| Users API | `src/app/api/users/[userId]/route.ts` | ✅ |

---

## Getting Started (Development)

```bash
# 1. Seed mock personas
curl -X POST http://localhost:3000/api/social/seed \
  -H "Content-Type: application/json" \
  -d '{"userId": "my-user-id", "autoConnect": true}'

# 2. Get social recommendations
curl "http://localhost:3000/api/social/recommendations?userId=my-user-id"

# 3. Filter by group
curl "http://localhost:3000/api/social/recommendations?userId=my-user-id&groups=family"
```

---

## Stakeholders

| Role | Responsibility |
|------|----------------|
| Product | Requirements, priorities, success metrics |
| Engineering | Implementation, architecture, testing |
| Design | UI/UX for social features |
| QA | Test coverage, edge case validation |
| Security | Privacy review, access control |

---

## Timeline

| Phase | Duration | Status |
|-------|----------|--------|
| Phase 1: Core Connections | 1 week | ✅ Complete |
| Phase 2: Enhanced Discovery | 2 weeks | 🔲 Planned |
| Phase 3: Social Engagement | 2 weeks | 🔲 Planned |
| Phase 4: Advanced Filtering | 1 week | 🔲 Planned |

---

## Related Documents

- User flow diagram (provided by stakeholder)
- Media Discovery Platform architecture
- TMDB API integration guide
- Authentication system design (pending)

---

*Generated: December 2024*
*Version: 1.0.0*
*SPARC Methodology: Specification → Pseudocode → Architecture → Refinement → Completion*
