# BadgeList Component

## Overview
The `BadgeList` component displays user trust badges fetched from the API. It provides visual indicators of user credibility, verification status, and trading success.

## Features
- **Automatic API Integration**: Fetches badges from `/api/v1/users/:id/badges`
- **Responsive Display**: Shows full label on desktop, icon-only on mobile (via Tailwind's `hidden sm:inline`)
- **Color-Coded Badges**: Each badge type has distinct styling for quick visual recognition
- **Accessible Tooltips**: Badge descriptions shown on hover via `title` attribute
- **Graceful Loading**: Shows "Chargement des badges..." during fetch; null if no badges

## Props
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `userId` | string | Yes | The user ID to fetch badges for |

## Badge Types
```
VERIFIED - ✓ (Blue) - Email-verified user
TEN_EXCHANGES - 🔄 (Green) - 10+ completed exchanges
FIVE_STARS - ⭐ (Yellow) - 5-star rating achieved
TOP_TRADER - 👑 (Purple) - Monthly top trader badge
```

## Usage

### On Profile Page
```jsx
import BadgeList from '../components/BadgeList'

// In component
<BadgeList userId={authenticatedUser.id} />
```

### On Owner Profile (Item Detail)
```jsx
<BadgeList userId={owner.id} />
```

## Integration Points

### Backend Data Structure
The API endpoint `/api/v1/users/:id/badges` returns:
```json
{
  "data": [
    {
      "code": "verified",
      "name": "Utilisateur vérifié",
      "description": "Email address verified",
      "icon": "✓"
    }
  ]
}
```

### Styling
- **Badge Container**: Flexbox row with `space-x-2` spacing
- **Individual Badge**: `px-2 py-1 rounded-full text-sm font-medium` with color variants
- **Icon + Label**: Flex layout with optional label visibility on mobile

## Customization

### Adding New Badge Types
1. Add to `BADGE_COLORS` dict (e.g., `custom_badge: 'bg-rose-100 text-rose-800'`)
2. Add to `BADGE_ICONS` dict (e.g., `custom_badge: '🎖️'`)
3. Add to `BADGE_LABELS` dict (e.g., `custom_badge: 'Custom badge label'`)

### Styling Example
To change color scheme, modify the dicts:
```javascript
const BADGE_COLORS = {
  verified: 'bg-indigo-100 text-indigo-800', // Changed from blue
  // ...
}
```

## Error Handling
- **Network Errors**: Logged to console; badge section remains hidden
- **Invalid userId**: No badges fetched; component returns null gracefully
- **Empty Badge List**: Component returns null (no DOM rendering)

## Performance Notes
- Single API call per user ID (memoization recommended for production)
- Minimal DOM footprint when badges absent
- Icon + short label ideal for tight layout constraints

## Future Enhancements
- [ ] Add skeleton loading state for better UX
- [ ] Support badge expiry (e.g., TOP_TRADER badge expiry animation)
- [ ] Batch badge fetches for multiple users on same page
- [ ] Badge click → detailed history/criteria modal
