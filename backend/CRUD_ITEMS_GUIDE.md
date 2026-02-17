# 👕 Complete CRUD System for Clothing Items

## Overview

A comprehensive REST API for managing clothing items with full CRUD operations, advanced filtering, search, and image upload capabilities.

---

## 📊 Item Model Schema

Each clothing item has the following fields:

```javascript
{
  // Required Fields
  title: String,           // 5-100 characters
  description: String,     // 20-2000 characters
  price: Number,          // >= 0
  category: String,       // See categories below
  condition: String,      // See conditions below
  size: String,          // See sizes below
  owner: ObjectId,       // Reference to User
  
  // Optional Fields
  brand: String,          // Max 50 characters
  estimatedValue: Number, // >= 0 (defaults to price)
  images: [String],      // Max 5 images
  tags: [String],        // Custom tags
  isExchangeable: Boolean, // Default: true
  isActive: Boolean,     // Default: true
  isSold: Boolean,      // Default: false
  
  // Analytics
  viewCount: Number,
  favoriteCount: Number,
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

### Enums

**Categories:**
- `tops` - T-shirts, shirts, blouses
- `bottoms` - Pants, jeans, shorts, skirts
- `dresses` - All types of dresses
- `jackets` - Coats, jackets, blazers
- `shoes` - All footwear
- `accessories` - Bags, jewelry, belts, etc.
- `activewear` - Sports and gym clothing
- `other` - Miscellaneous items

**Conditions:**
- `excellent` - Like new, no visible wear
- `good` - Minor signs of wear
- `fair` - Obvious signs of wear but still good
- `poor` - Heavily worn, visible damage

**Sizes:**
- `XS`, `S`, `M`, `L`, `XL`, `XXL`, `oneSize`

---

## 🔐 Authentication

Most endpoints require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## 📍 API Endpoints

### Base URL
```
/api/v1/items
```

---

## 1️⃣ Create Item

Create a new clothing item.

**Endpoint:** `POST /api/v1/items`

**Authentication:** Required ✅

**Content-Type:** `multipart/form-data` (for images) or `application/json`

**Request Body:**

```json
{
  "title": "Nike Air Max Running Shoes",
  "description": "Barely worn Nike Air Max shoes in excellent condition. Perfect for running or casual wear. Original box included.",
  "brand": "Nike",
  "price": 45.99,
  "estimatedValue": 50.00,
  "category": "shoes",
  "condition": "excellent",
  "size": "M",
  "tags": "running, sports, nike, athletic",
  "isExchangeable": true
}
```

**With Images (multipart/form-data):**

```bash
curl -X POST http://localhost:5000/api/v1/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "title=Nike Air Max Running Shoes" \
  -F "description=Barely worn Nike Air Max..." \
  -F "brand=Nike" \
  -F "price=45.99" \
  -F "category=shoes" \
  -F "condition=excellent" \
  -F "size=M" \
  -F "images=@/path/to/image1.jpg" \
  -F "images=@/path/to/image2.jpg"
```

**Response (201):**

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Article créé avec succès",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Nike Air Max Running Shoes",
    "description": "Barely worn Nike Air Max shoes...",
    "brand": "Nike",
    "price": 45.99,
    "estimatedValue": 50.00,
    "category": "shoes",
    "condition": "excellent",
    "size": "M",
    "images": ["image1-1234567890.jpg", "image2-1234567891.jpg"],
    "tags": ["running", "sports", "nike", "athletic"],
    "owner": "507f1f77bcf86cd799439012",
    "isExchangeable": true,
    "isActive": true,
    "isSold": false,
    "viewCount": 0,
    "favoriteCount": 0,
    "createdAt": "2026-02-17T10:00:00.000Z",
    "updatedAt": "2026-02-17T10:00:00.000Z"
  }
}
```

**Validation Rules:**
- ✅ Title: 5-100 characters, required
- ✅ Description: 20-2000 characters, required
- ✅ Brand: Max 50 characters, optional
- ✅ Price: Positive number, required
- ✅ Category: Must be one of the valid categories
- ✅ Condition: Must be one of the valid conditions
- ✅ Size: Must be one of the valid sizes
- ✅ Images: Max 5 images, max 5MB each

---

## 2️⃣ Get All Items (with Filtering)

Retrieve a paginated list of items with advanced filtering options.

**Endpoint:** `GET /api/v1/items`

**Authentication:** Not required ❌

**Query Parameters:**

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `page` | Number | Page number (default: 1) | `?page=2` |
| `limit` | Number | Items per page (default: 10) | `?limit=20` |
| `category` | String | Filter by category | `?category=shoes` |
| `condition` | String | Filter by condition | `?condition=excellent` |
| `size` | String | Filter by size | `?size=M` |
| `brand` | String | Filter by brand (case-insensitive) | `?brand=nike` |
| `minPrice` | Number | Minimum price | `?minPrice=20` |
| `maxPrice` | Number | Maximum price | `?maxPrice=100` |
| `sortBy` | String | Sort field (default: createdAt) | `?sortBy=price` |
| `sortOrder` | String | asc or desc (default: desc) | `?sortOrder=asc` |
| `search` | String | Full-text search | `?search=running` |

**Example Requests:**

```bash
# Get all items
GET /api/v1/items

# Filter by size and brand
GET /api/v1/items?size=M&brand=Nike

# Filter by category and price range
GET /api/v1/items?category=shoes&minPrice=30&maxPrice=100

# Filter by brand and condition
GET /api/v1/items?brand=Adidas&condition=excellent

# Search with multiple filters
GET /api/v1/items?search=running&category=shoes&size=L&sortBy=price&sortOrder=asc

# Pagination
GET /api/v1/items?page=2&limit=20
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Articles récupérés",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Nike Air Max Running Shoes",
      "brand": "Nike",
      "size": "M",
      "condition": "excellent",
      "price": 45.99,
      "category": "shoes",
      "images": ["image1.jpg"],
      "owner": {
        "_id": "507f1f77bcf86cd799439012",
        "firstName": "John",
        "lastName": "Doe",
        "averageRating": 4.5
      },
      "createdAt": "2026-02-17T10:00:00.000Z"
    }
    // ... more items
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "pages": 5
  }
}
```

---

## 3️⃣ Get Single Item

Retrieve details of a specific item.

**Endpoint:** `GET /api/v1/items/:id`

**Authentication:** Not required ❌

**Example Request:**

```bash
GET /api/v1/items/507f1f77bcf86cd799439011
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article récupéré avec succès",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Nike Air Max Running Shoes",
    "description": "Barely worn Nike Air Max shoes in excellent condition...",
    "brand": "Nike",
    "price": 45.99,
    "estimatedValue": 50.00,
    "category": "shoes",
    "condition": "excellent",
    "size": "M",
    "images": ["image1.jpg", "image2.jpg"],
    "tags": ["running", "sports", "nike"],
    "owner": {
      "_id": "507f1f77bcf86cd799439012",
      "firstName": "John",
      "lastName": "Doe",
      "averageRating": 4.5,
      "totalReviews": 12
    },
    "isExchangeable": true,
    "isActive": true,
    "isSold": false,
    "viewCount": 15,
    "favoriteCount": 3,
    "createdAt": "2026-02-17T10:00:00.000Z",
    "updatedAt": "2026-02-17T10:00:00.000Z"
  }
}
```

**Note:** View count is automatically incremented with each request.

**Error Response (404):**

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Article non trouvé"
}
```

---

## 4️⃣ Update Item

Update an existing item (owner only).

**Endpoint:** `PATCH /api/v1/items/:id`

**Authentication:** Required ✅ (Must be item owner)

**Request Body:**

All fields are optional. Only include fields you want to update:

```json
{
  "title": "Nike Air Max Running Shoes - Updated",
  "brand": "Nike",
  "price": 39.99,
  "condition": "good",
  "size": "L",
  "description": "Updated description...",
  "isExchangeable": false
}
```

**Example Request:**

```bash
curl -X PATCH http://localhost:5000/api/v1/items/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "price": 39.99,
    "condition": "good"
  }'
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article mis à jour avec succès",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Nike Air Max Running Shoes - Updated",
    "brand": "Nike",
    "price": 39.99,
    "condition": "good",
    // ... other fields
    "updatedAt": "2026-02-17T11:00:00.000Z"
  }
}
```

**Error Responses:**

```json
// Not the owner (403)
{
  "success": false,
  "statusCode": 403,
  "message": "Vous ne pouvez modifier que vos articles"
}

// Item already sold (400)
{
  "success": false,
  "statusCode": 400,
  "message": "Cet article a déjà été vendu"
}

// Item not found (404)
{
  "success": false,
  "statusCode": 404,
  "message": "Article non trouvé"
}
```

---

## 5️⃣ Delete Item

Delete an item (owner only).

**Endpoint:** `DELETE /api/v1/items/:id`

**Authentication:** Required ✅ (Must be item owner)

**Example Request:**

```bash
curl -X DELETE http://localhost:5000/api/v1/items/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article supprimé avec succès"
}
```

**Note:** This permanently deletes the item and all associated images. The user's item count is automatically decremented.

**Error Responses:**

```json
// Not the owner (403)
{
  "success": false,
  "statusCode": 403,
  "message": "Vous ne pouvez supprimer que vos articles"
}

// Item not found (404)
{
  "success": false,
  "statusCode": 404,
  "message": "Article non trouvé"
}
```

---

## 6️⃣ Get Items by User

Retrieve all items belonging to a specific user.

**Endpoint:** `GET /api/v1/items/user/:userId`

**Authentication:** Not required ❌

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | Number | Page number (default: 1) |
| `limit` | Number | Items per page (default: 10) |

**Example Request:**

```bash
GET /api/v1/items/user/507f1f77bcf86cd799439012?page=1&limit=20
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Articles de l'utilisateur récupérés",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Nike Air Max Running Shoes",
      "brand": "Nike",
      "size": "M",
      "price": 45.99,
      // ... other fields
    }
    // ... more items
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5,
    "pages": 1
  }
}
```

---

## 7️⃣ Search Items

Full-text search across item titles, descriptions, and tags.

**Endpoint:** `GET /api/v1/items/search`

**Authentication:** Not required ❌

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | String | Search query (min 2 characters) |
| `page` | Number | Page number (default: 1) |
| `limit` | Number | Items per page (default: 10) |

**Example Request:**

```bash
GET /api/v1/items/search?q=nike+running&page=1&limit=10
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Articles trouvés",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Nike Air Max Running Shoes",
      "brand": "Nike",
      // ... other fields
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "pages": 1
  }
}
```

**Note:** Results are sorted by relevance score.

---

## 🎯 Filtering Examples

### Filter by Size and Brand

Get all Nike items in size M:

```bash
GET /api/v1/items?size=M&brand=Nike
```

### Filter by Brand Only

Get all Adidas items:

```bash
GET /api/v1/items?brand=Adidas
```

### Multiple Filters

Get excellent condition shoes from Nike in size L, priced between $30-$100:

```bash
GET /api/v1/items?category=shoes&brand=Nike&size=L&condition=excellent&minPrice=30&maxPrice=100
```

### Case-Insensitive Brand Search

The brand filter is case-insensitive, so these are equivalent:

```bash
GET /api/v1/items?brand=nike
GET /api/v1/items?brand=Nike
GET /api/v1/items?brand=NIKE
```

---

## 📸 Image Upload

### Upload Images

Images can be uploaded when creating or updating items using `multipart/form-data`:

```bash
curl -X POST http://localhost:5000/api/v1/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "title=Nike Shoes" \
  -F "description=Great shoes..." \
  -F "brand=Nike" \
  -F "price=50" \
  -F "category=shoes" \
  -F "condition=excellent" \
  -F "size=M" \
  -F "images=@/path/to/image1.jpg" \
  -F "images=@/path/to/image2.jpg" \
  -F "images=@/path/to/image3.jpg"
```

**Constraints:**
- Max 5 images per item
- Max 5MB per image
- Supported formats: JPEG, PNG, JPG, WEBP

---

## 🔒 Authorization Rules

| Endpoint | Public | Authenticated | Owner Only |
|----------|--------|---------------|------------|
| Create Item | ❌ | ✅ | ✅ |
| Get All Items | ✅ | ✅ | ✅ |
| Get Single Item | ✅ | ✅ | ✅ |
| Get User Items | ✅ | ✅ | ✅ |
| Search Items | ✅ | ✅ | ✅ |
| Update Item | ❌ | ❌ | ✅ |
| Delete Item | ❌ | ❌ | ✅ |

---

## 📊 Database Indexes

For optimal performance, the following indexes are created:

- `owner` - Fast lookup by user
- `category` - Fast filtering by category
- `brand` - Fast filtering by brand
- `size` - Fast filtering by size
- `isActive + isSold` - Fast filtering of available items
- `createdAt` - Fast sorting by date
- Text index on `title`, `description`, `tags` - Fast full-text search

---

## ⚡ Performance Tips

1. **Use pagination** - Always specify `limit` to avoid large responses
2. **Filter before search** - Apply category/condition filters before text search
3. **Use specific queries** - The more filters you apply, the faster the query
4. **Cache results** - Consider caching frequently accessed items on the client

---

## 🧪 Testing Examples

### Using cURL

```bash
# Create an item
curl -X POST http://localhost:5000/api/v1/items \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Vintage Levi Jeans",
    "description": "Classic Levi 501 jeans in great condition. Size 32x34.",
    "brand": "Levis",
    "price": 35.00,
    "category": "bottoms",
    "condition": "good",
    "size": "L"
  }'

# Get all Nike shoes in size M
curl "http://localhost:5000/api/v1/items?brand=Nike&category=shoes&size=M"

# Update an item
curl -X PATCH http://localhost:5000/api/v1/items/ITEM_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"price": 30.00}'

# Delete an item
curl -X DELETE http://localhost:5000/api/v1/items/ITEM_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Using JavaScript (Fetch API)

```javascript
// Create item
const response = await fetch('http://localhost:5000/api/v1/items', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    title: 'Nike Running Shoes',
    description: 'Barely worn Nike shoes...',
    brand: 'Nike',
    price: 45.99,
    category: 'shoes',
    condition: 'excellent',
    size: 'M'
  })
});

const data = await response.json();

// Get items with filters
const items = await fetch(
  'http://localhost:5000/api/v1/items?size=M&brand=Nike&page=1&limit=10'
);

const result = await items.json();
```

---

## 🎨 Frontend Integration

### React Example

```jsx
import { useState, useEffect } from 'react';

function ItemsList() {
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({
    size: '',
    brand: '',
    category: '',
    page: 1
  });

  useEffect(() => {
    fetchItems();
  }, [filters]);

  const fetchItems = async () => {
    const queryString = new URLSearchParams(filters).toString();
    const response = await fetch(`/api/v1/items?${queryString}`);
    const data = await response.json();
    setItems(data.data);
  };

  const createItem = async (itemData) => {
    const response = await fetch('/api/v1/items', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(itemData)
    });
    
    const result = await response.json();
    if (result.success) {
      fetchItems(); // Refresh list
    }
  };

  return (
    <div>
      {/* Filters */}
      <select onChange={(e) => setFilters({...filters, size: e.target.value})}>
        <option value="">All Sizes</option>
        <option value="S">S</option>
        <option value="M">M</option>
        <option value="L">L</option>
      </select>

      <input 
        type="text"
        placeholder="Filter by brand"
        onChange={(e) => setFilters({...filters, brand: e.target.value})}
      />

      {/* Items List */}
      {items.map(item => (
        <div key={item._id}>
          <h3>{item.title}</h3>
          <p>Brand: {item.brand}</p>
          <p>Size: {item.size}</p>
          <p>Price: ${item.price}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## ✅ Summary

Your CRUD system now includes:

- ✅ **Complete CRUD operations** (Create, Read, Update, Delete)
- ✅ **Brand field** added to items
- ✅ **Advanced filtering** by size, brand, category, condition, price
- ✅ **Full-text search** across titles, descriptions, tags
- ✅ **Pagination** for efficient data loading
- ✅ **Image upload** support (max 5 images)
- ✅ **Owner authorization** for updates and deletes
- ✅ **User items endpoint** to get all items by user
- ✅ **Proper validation** for all fields
- ✅ **Database indexes** for optimal performance
- ✅ **Automatic counters** (view count, user item count)
- ✅ **Clean controller structure** following best practices

All endpoints are production-ready with proper error handling, validation, and security! 🚀
