# Integration Guide: AddItemForm Component

## Overview
The `AddItemForm` component provides a modern, responsive form for adding clothing items to the marketplace.

## Features
- Modern, premium design with Tailwind CSS
- Mobile-first responsive layout
- Image preview before upload (max 5 images)
- Clear error messages
- Input validation (client-side)
- Support for both FR and EN field names (API compatible)
- Automatic image upload to `/api/v1/uploads/items`
- Item creation to `/api/v1/items`

## Usage

### 1. Import and Use the Component
```jsx
import AddItemForm from './components/AddItemForm';

function MyPage() {
  return (
    <AddItemForm onSuccess={() => console.log('Item created!')} />
  );
}
```

### 2. Use with Page/Route
The form is already integrated in `AddItemPage.jsx` and available at `/add-item` route.

```jsx
import AddItemPage from './pages/AddItemPage';

// In your App.jsx routes:
<Route path="/add-item" element={<AddItemPage />} />
```

## API Integration

### Prerequisites
- User must be authenticated (token stored in `localStorage.token`)
- Backend must be running on the same domain or properly configured CORS

### Flow
1. **Upload Images** → `POST /api/v1/uploads/items` (multipart/form-data)
   - Returns array of image URLs
2. **Create Item** → `POST /api/v1/items` (application/json)
   - Includes image URLs from step 1

### Example Request (from form)
```javascript
// Images uploaded first
const imageUrls = await uploadImages();

// Then item created
const response = await fetch('/api/v1/items', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    titre: 'T-shirt Nike',
    description: 'Very good condition...',
    marque: 'Nike',
    categorie: 'T-shirts',
    taille: 'M',
    etat: 'tres_bon_etat',
    prix: 15,
    valeurEchange: 20,
    disponibleEchange: true,
    images: imageUrls
  })
});
```

## Validation Rules

### Client-Side (Form)
- `titre`: Required, max 140 chars
- `description`: Required, max 4000 chars
- `marque`: Required
- `categorie`: Required (dropdown options)
- `taille`: Required, must be in `ALLOWED_SIZES`
- `etat`: Required, one of: neuf, tres_bon_etat, bon_etat, correct
- `prix`: Required, non-negative number
- `images`: Optional, max 5 files, max 5MB each

### Server-Side (API)
Same validation rules plus:
- File MIME type check (jpeg, png)
- File size enforcement (5MB per image)
- Maximum 5 images
- Price must be non-negative

## Customization

### Change Field Labels
Edit in `AddItemForm.jsx`:
```jsx
<label className="block text-sm font-semibold text-gray-900 mb-2">
  Your Custom Label
</label>
```

### Change Categories
Update `CATEGORIES` array in `AddItemForm.jsx`:
```jsx
const CATEGORIES = ['Your', 'Custom', 'Categories'];
```

### Change Sizes
Update `ALLOWED_SIZES` array in `AddItemForm.jsx` (must match backend):
```jsx
const ALLOWED_SIZES = ['XXS', 'S', /* ... */];
```

### Customize Styling
All styles use Tailwind CSS classes. Modify directly:
```jsx
<div className="space-y-6">   {/* gap between sections */}
  {/* Your fields */}
</div>
```

## Error Handling

### Validation Errors
- Displayed in red box above form
- Clear, specific messages
- User can correct and resubmit

### Upload Errors
- File size exceeds 5MB
- File type not supported (jpg, jpeg, png only)
- Too many files (max 5)

### API Errors
- Network errors
- Authentication failures
- Server validation failures

All errors are displayed in the form UI.

## Success Handling

On successful item creation:
1. Form is cleared
2. Success message displayed (green box)
3. `onSuccess` callback invoked after 2 seconds
4. Typically redirects to home page

## Environment Requirements

### Frontend Dependencies
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.14.1"
}
```

### Backend Endpoints Required
- `POST /api/v1/uploads/items` - Image upload
- `POST /api/v1/items` - Item creation

Both endpoints require Bearer token authentication.

## Accessibility

- Semantic HTML (`<form>`, `<label>`, `<input>`, `<select>`, `<button>`)
- Proper label associations (`htmlFor` attributes)
- Focus indicators (ring classes)
- Error messages linked to fields
- Responsive touch targets (min 44px height)

## Performance

- Images loaded from uploads directory
- Form validation before API calls
- Multipart form data for file uploads
- JSON for metadata
- No unnecessary re-renders

## Browser Support

Works on all modern browsers:
- Chrome, Firefox, Safari (latest versions)
- Mobile browsers (iOS Safari, Chrome Mobile)
- Edge (all versions)
