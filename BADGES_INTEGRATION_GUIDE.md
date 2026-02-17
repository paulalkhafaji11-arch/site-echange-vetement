# Trust Badge System — Complete Integration Guide

## Overview
The Sauge platform includes a comprehensive trust badge system that reinforces user credibility and incentivizes positive behavior. Badges are awarded automatically based on verifiable metrics and displayed prominently across the platform.

## System Architecture

### Database Models
```
User
├── badges[] (static badge codes earned)
└── dynamicBadges[] (temporal badges with expiry)

Badge (definitions stored separately if using collection)
├── code (unique identifier: verified, ten_exchanges, five_stars, top_trader)
├── name (display name in French)
├── description (detailed criteria explanation)
├── icon (emoji or symbol)
└── criteria (flexible object for rule evaluation)
```

### Badge Types

#### 1. **VERIFIED** (✓ Blue)
- **Criteria**: Email address verified + profile name provided
- **Award Condition**: Automatic on user registration
- **Revocation**: Never (static badge)
- **Display**: Profile & owner profile widget

#### 2. **TEN_EXCHANGES** (🔄 Green)
- **Criteria**: 10+ completed exchanges (status = "échange_complété")
- **Award Condition**: Automatic when user reaches milestone
- **Revocation**: Never (lifetime achievement)
- **Display**: Profile & owner profile widget

#### 3. **FIVE_STARS** (⭐ Yellow)
- **Criteria**: Average rating = 5.0 AND 10+ reviews received
- **Award Condition**: Automatic after 10th five-star review
- **Revocation**: If future review drops rating, badge removed automatically
- **Display**: Profile & owner profile widget

#### 4. **TOP_TRADER** (👑 Purple)
- **Criteria**: Highest exchange count + highest rating in current month
- **Award Condition**: Monthly scheduled job (1st of month, 00:00 UTC)
- **Revocation**: Automatic at month-end; re-awarded if criteria met next month
- **Display**: Profile & owner profile widget

## Backend Implementation

### Service Layer (`src/services/badgeService.js`)
```javascript
// Auto-award static badges on user events
await badgeService.checkAndAwardBadges(userId)
  → Checks all 4 badge types
  → Adds eligible badge codes to user.badges[]
  → Idempotent (won't duplicate)

// Scheduled monthly job
await badgeService.awardMonthlyTopTraderBadge()
  → Aggregates user stats for current month
  → Identifies top trader
  → Adds { code: 'top_trader', month: '2024-01' } to dynamicBadges[]

// Fetch badges for API response
const badges = await badgeService.getBadgesForUser(userId)
  → Returns array of badge definitions for frontend
  → Includes: code, name, description, icon
```

### Integration Points

#### On User Registration
```javascript
// src/controllers/authController.js → register()
const user = await User.create({ email, password, name })
await badgeService.checkAndAwardBadges(user._id)
// VERIFIED badge auto-added if email + name present
```

#### On Exchange Completion
```javascript
// src/controllers/exchangeController.js → when exchange marked complete
const updatedExchange = exchange.setStatus('échange_complété', userId, metadata)
await badgeService.checkAndAwardBadges(exchange.requester)
await badgeService.checkAndAwardBadges(exchange.owner)
// TEN_EXCHANGES auto-added if user reaches milestone
```

#### On Review Creation
```javascript
// src/controllers/reviewController.js → createReview()
const review = await Review.create({ exchange, from, to, rating })
await badgeService.checkAndAwardBadges(review.to) // recipient of review
// FIVE_STARS auto-added if average = 5.0 + count >= 10
```

#### Monthly Scheduled Job
```javascript
// src/jobs/badgeJobs.js or server startup
const schedule = require('node-schedule')
schedule.scheduleJob('0 0 1 * *', async () => {
  await badgeService.awardMonthlyTopTraderBadge()
})
// TOP_TRADER awarded on 1st of month
```

### API Endpoint

**GET /api/v1/users/:id/badges**

Response:
```json
{
  "data": [
    {
      "code": "verified",
      "name": "Utilisateur vérifié",
      "description": "Adresse email vérifiée",
      "icon": "✓"
    },
    {
      "code": "top_trader",
      "name": "Top échangeur du mois",
      "description": "Utilisateur le plus actif ce mois-ci",
      "icon": "👑"
    }
  ]
}
```

## Frontend Implementation

### BadgeList Component (`frontend/src/components/BadgeList.jsx`)
```jsx
import BadgeList from '../components/BadgeList'

// Usage
<BadgeList userId="user-id-123" />
```

**Features**:
- Fetches `/api/v1/users/:id/badges` on mount
- Displays icons + labels (labels hidden on mobile via `hidden sm:inline`)
- Color-coded by badge type
- Tooltips with full descriptions
- Graceful loading + error handling

**Integration Points**:
1. **ProfilePage**: Shows current user's badges
2. **OwnerProfile Widget**: Shows item owner's badges for trust signal
3. **Exchanges List**: Could show badges in exchange cards (future)

### UI Layout

#### Profile Page
```
┌─────────────────────────────┐
│  Avatar                     │
│  Marine Dupont              │
│  Paris, FR                  │
│  ⭐4.8 (120 avis)           │
│  [✓] [🔄] [⭐] [👑]        │  ← Badge Row
│ [Modifier le profil]        │
└─────────────────────────────┘
```

#### Owner Profile Widget (Item Detail)
```
┌──────────────────────────────┐
│ [Avatar] Marine Dupont       │
│          120 avis • ⭐4.8     │
│ [✓] [🔄] [⭐]               │  ← Badge Row
│ [Contacter le propriétaire]  │
└──────────────────────────────┘
```

## Styling & Customization

### Badge Colors (Tailwind CSS)
```javascript
BADGE_COLORS = {
  verified: 'bg-blue-100 text-blue-800',
  ten_exchanges: 'bg-green-100 text-green-800',
  five_stars: 'bg-yellow-100 text-yellow-800',
  top_trader: 'bg-purple-100 text-purple-800'
}
```

### Icons (Emoji)
```javascript
BADGE_ICONS = {
  verified: '✓',
  ten_exchanges: '🔄',
  five_stars: '⭐',
  top_trader: '👑'
}
```

## Future Enhancements

### 1. Badge Leveling
```javascript
// Add badge levels: Bronze, Silver, Gold, Platinum
const BADGE_LEVELS = {
  ten_exchanges: { bronze: 10, silver: 25, gold: 50, platinum: 100 },
  five_stars: { bronze: 5, silver: 20, gold: 50 }
}
```

### 2. Badge Expiry & Revocation
```javascript
// Extend User.dynamicBadges
dynamicBadges: [{
  code: 'top_trader',
  month: '2024-01',
  expiryDate: Date,
  awardedAt: Date
}]

// Auto-remove expired badges on user fetch
user.dynamicBadges = user.dynamicBadges.filter(b => b.expiryDate > now)
```

### 3. Badge History
```javascript
// New collection: BadgeHistory
{
  userId, badgeCode, action: 'award' | 'revoke',
  awardedAt, revokedAt, reason
}
```

### 4. Badge Analytics
```javascript
// Dashboard: Badge distribution, earning rate, correlation with activity
GET /api/v1/admin/badges/stats
→ { totalAwarded, byType, avgPerUser, ... }
```

### 5. Interactive Badge Details Modal
```jsx
// Click badge → show:
// - Criteria met
// - Date awarded
// - Similar users with badge
// - How to earn it (if not owned)
```

## Database Indexes (MongoDB)
```javascript
// User model
db.users.createIndex({ badges: 1 })
db.users.createIndex({ dynamicBadges: 1 })

// Exchange model
db.exchanges.createIndex({ 'status': 1, 'createdAt': 1 }) // for monthly aggregation

// Review model
db.reviews.createIndex({ 'to': 1, 'rating': 1 }) // for rating calculation
```

## Performance Considerations

### Optimization Strategies
1. **Caching**: Cache user badges for 1 hour (Redis key: `user:${id}:badges`)
2. **Batch Processing**: Fetch badges for multiple users via POST endpoint
3. **Lazy Loading**: Show reduced badge set initially, expand on click
4. **Aggregation Pipeline**: Use MongoDB aggregation for monthly TOP_TRADER calculation

### Example Aggregation (Monthly Top Trader)
```javascript
db.exchanges.aggregate([
  {
    $match: {
      status: 'échange_complété',
      updatedAt: { $gte: monthStart, $lt: monthEnd }
    }
  },
  {
    $group: {
      _id: '$owner',
      count: { $sum: 1 },
      avgRating: { $avg: '$rating' }
    }
  },
  { $sort: { count: -1, avgRating: -1 } },
  { $limit: 1 }
])
```

## Testing

### Unit Tests (Badge Service)
```javascript
describe('badgeService', () => {
  it('awards VERIFIED badge on registration', async () => {
    const user = await User.create({ email, name })
    await badgeService.checkAndAwardBadges(user._id)
    user.badges.should.include('verified')
  })

  it('awards TEN_EXCHANGES at milestone', async () => {
    // Create 10 completed exchanges
    await badgeService.checkAndAwardBadges(user._id)
    user.badges.should.include('ten_exchanges')
  })
})
```

### Integration Tests
```javascript
describe('Badge Integration', () => {
  it('displays badges on user profile', async () => {
    const res = await request(app).get(`/api/v1/users/${userId}/badges`)
    res.status.should.equal(200)
    res.body.data.should.be.an('array')
  })
})
```

## Troubleshooting

### Badges Not Appearing
1. Check API returns data: `GET /api/v1/users/:id/badges`
2. Verify User schema has `badges` and `dynamicBadges` fields
3. Check browser console for fetch errors
4. Verify badgeService functions called on user events

### Duplicate Badges
1. badgeService.checkAndAwardBadges() is idempotent by design
2. If duplicates appear, check for race conditions in concurrent requests
3. Add unique index on User.badges: `unique: true` per code

### Monthly Job Not Firing
1. Check node-schedule/bull queue status
2. Verify job runs at correct time (1st of month, 00:00 UTC)
3. Monitor logs for errors in awardMonthlyTopTraderBadge()

## Resources
- [BadgeList Component Docs](./frontend/src/components/BadgeList.README.md)
- [Badge Service Docs](./src/services/BADGES_README.md)
- API Endpoint: `GET /api/v1/users/:id/badges`
- Database Models: `src/models/Badge.js`, `src/models/User.js`
